"""
This is the main entry point for the agent.
It defines the workflow graph, state, tools, nodes and edges.
"""

from enum import Enum
import json
from pydantic import BaseModel
from typing_extensions import Literal
from litellm import completion
from crewai.flow.flow import Flow, start, router, listen

from copilotkit.crewai import copilotkit_stream, CopilotKitState, copilotkit_predict_state
import logging
from typing import Any, cast
logger = logging.getLogger(__name__)
logger.setLevel(logging.DEBUG)


class Customer(BaseModel):
    name: str
    company: str
    email: str
    phone: str


class PaymentMethod(str, Enum):
    """
    The payment method for the invoice.
    """

    CASH = "Cash"
    CREDIT_CARD = "Credit Card"
    BANK_TRANSFER = "Bank Transfer"


class Item(BaseModel):
    """
    The item for the invoice.
    """

    name: str
    description: str
    qty: int
    amount: float


class Invoice(BaseModel):
    """
    The invoice for the invoice.
    """

    payment_methods: list[PaymentMethod]
    items: list[Item]
    note: str
    tax_rate: float
    customer: Customer
    due_date: str


class AgentState(CopilotKitState):
    """
    Here we define the state of the agent

    In this instance, we're inheriting from CopilotKitState, which will bring in
    the CopilotKitState fields.
    """

    invoice: Invoice = None


# GENERATE_NOTE_TAX_AND_DUE_DATE_TOOL = {
#     "type": "function",
#     "function": {
#         "name": "generate_note_tax_and_due_date",
#         "description": "Generate details such as note to customer, tax rate, and due date for the invoice",
#     },
#     "parameters": {
#         "type": "object",
#         "properties": {
#             "note": {"type": "string", "description": "The note to the customer"},
#             "due_date": {
#                 "type": "string",
#                 "description": "The due date of the invoice. The format should be DD/MM/YYYY",
#             },
#             "tax_rate": {
#                 "type": "number",
#                 "description": "The tax rate for the invoice. 10.0 is 10%",
#             },
#         },
#     },
# }

# GENERATE_CUSTOMER_DETAILS_TOOL = {
#     "type": "function",
#     "function": {
#         "name": "generate_customer_details",
#         "description": "Generate customer details for the invoice",
#         "parameters": {
#             "type": "object",
#             "properties": {
#                 "customer": {
#                     "type": "object",
#                     "properties": {
#                         "name": {
#                             "type": "string",
#                             "description": "The name of the customer",
#                         },
#                         "company": {
#                             "type": "string",
#                             "description": "The company of the customer",
#                         },
#                         "email": {
#                             "type": "string",
#                             "description": "The email of the customer",
#                         },
#                         "phone": {
#                             "type": "string",
#                             "description": "The phone of the customer",
#                         },
#                     },
#                 },
#             },
#         },
#     },
# }

# GENERATE_INVOICE_TOOL = {
#     "type": "function",
#     "function": {
#         "name": "generate_invoice",
#         "description": " ".join(
#             """
#         Generate or modify an existing invoice for the user.
#         When creating a new invoice, specify all fields.
#         When modifying, only fill optional fields if they need changes.
#         Do not remove the current state of the invoice, only if told to do so.
#         """.split()
#         ),
#         "parameters": {
#             "type": "object",
#             "properties": {
#                 "payment_methods": {
#                     "type": "string",
#                     "description": "The payment method for the invoice",
#                     "enum": [method.value for method in PaymentMethod],
#                 },
#                 "items": {
#                     "type": "array",
#                     "description": "The items for the invoice",
#                     "required": ["name", "description", "qty", "amount"],
#                     "items": {
#                         "type": "object",
#                         "properties": {
#                             "name": {
#                                 "type": "string",
#                                 "description": "The name of the item",
#                             },
#                             "description": {
#                                 "type": "string",
#                                 "description": "The description of the item",
#                             },
#                             "qty": {
#                                 "type": "number",
#                                 "description": "The quantity of the item",
#                             },
#                             "amount": {
#                                 "type": "number",
#                                 "description": "The amount of the item",
#                             },
#                         },
#                     },
#                 },
#             },
#             "required": [
#                 "payment_methods",
#                 "items",
#             ],
#         },
#     },
# }

# tools = [
#     GENERATE_INVOICE_TOOL,
#     GENERATE_CUSTOMER_DETAILS_TOOL,
#     GENERATE_NOTE_TAX_AND_DUE_DATE_TOOL,
# ]

tool_handlers = {
    "get_weather": lambda args: f"The weather for {args['location']} is 70 degrees, clear skies, 45% humidity, 5 mph wind, and feels like 72 degrees."
    # your tool handler here
}


class InvoiceAgentFlow(Flow[AgentState]):
    """
    This is a invoice agent flow that uses the CopilotKit framework to create a chat agent.
    """

    @start()
    @listen("route_follow_up")
    async def check_for_user_feedback(self):
        if not self.state.messages:
            return

        last_message = cast(Any, self.state.messages[-1])

        # Handle CopilotKit tool result (user feedback)
        if last_message.get("role") == "tool":
            user_response = last_message.get("content")
            if user_response == "APPROVED":
                self.state.messages.append({
                    "role": "assistant",
                    "content": "✅ Customer details approved and saved.",
                })
                return
            if user_response == "CANCEL":
                self.state.messages.append({
                    "role": "assistant",
                    "content": "❌ Customer details update cancelled. Please provide new details or edit as needed.",
                })
                return

        # If no tool result yet, or it's a user message, continue as normal
        if last_message.get("role") == "user":
            self.state.messages.append({
                "role": "system",
                "content": (
                    "You are an invoice assistant. Use your tools to update invoice details; "
                    "do not just write them in plain text."
                )
            })


    @listen(check_for_user_feedback)
    async def chat(self):
        """
        Standard chat node based on the ReAct design pattern. It handles:
        - The model to use (and binds in CopilotKit actions and the tools defined above)
        - The system prompt
        - Getting a response from the model
        - Handling tool calls

        For more about the ReAct design pattern, see:
        https://www.perplexity.ai/search/react-agents-NcXLQhreS0WDzpVaS4m9Cg
        """

        # Clean up any incomplete tool calls in the message history
        cleaned_messages = []
        for msg in self.state.messages:
            if msg.get("role") == "assistant" and msg.get("tool_calls"):
                # If this is an assistant message with tool calls, make sure we have responses
                tool_call_ids = {call["id"] for call in msg["tool_calls"]}
                # Look ahead for tool responses
                has_responses = any(
                    m.get("role") == "tool" and m.get("tool_call_id") in tool_call_ids
                    for m in self.state.messages[self.state.messages.index(msg) + 1 :]
                )
                if not has_responses:
                    # If no responses found, add a default response
                    for tool_call in msg["tool_calls"]:
                        cleaned_messages.append(
                            {
                                "role": "tool",
                                "content": "Tool call processed.",
                                "tool_call_id": tool_call["id"],
                            }
                        )
            cleaned_messages.append(msg)

        # Update the message history with cleaned messages
        self.state.messages = cleaned_messages

        system_prompt = f"""
        You are a helpful assistant that generates invoices for the user.
        This is the current state of the invoice: {self.state.model_dump_json(indent=2)}
        Do not remove anything from the current state of the invoice, only if told to do so.
        
        The payment method is a string with the following values:
        One of {[payment_method.value for payment_method in PaymentMethod]}
        
        Use the generate_invoice tool to modify payment methods and items for the user.
        Use the generate_customer_details tool to modify customer details for the user such as name, company, email, or phone.
        Use the generate_note_tax_and_due_date tool to modify the note for the invoice, tax rate, and due date for the invoice.
        
        If multiple tools are needed, call them in order.
        """
        
        # try:
            # await copilotkit_predict_state({
            #     "invoice": {
            #         "tool_name": "generate_invoice",
            #         "tool_argument": "workout"
            #     }
            # })
        #     logger.debug("Successfully called copilotkit_predict_state")
        # except Exception as e:
        #     logger.error(f"Error in copilotkit_predict_state: {e}")
        #     return "route_end"

        # 1. Run the model and stream the response
        #    Note: In order to stream the response, wrap the completion call in
        #    copilotkit_stream and set stream=True.
        response = await copilotkit_stream(
            completion(
                # 1.1 Specify the model to use
                model="openai/gpt-4o",
                messages=[
                    {"role": "system", "content": system_prompt},
                    *self.state.messages,
                ],
                # 1.2 Bind the tools to the model
                tools=[
                    *self.state.copilotkit.actions,
                    # GENERATE_INVOICE_TOOL,
                    # GENERATE_CUSTOMER_DETAILS_TOOL,
                    # GENERATE_NOTE_TAX_AND_DUE_DATE_TOOL,
                ],
                # 1.3 Disable parallel tool calls to avoid race conditions,
                #     enable this for faster performance if you want to manage
                #     the complexity of running tool calls in parallel.
                parallel_tool_calls=False,
                stream=True,
            )
        )

        if not response or not response.choices:
            logger.error("No response or choices from model")
            return "route_end"

        message = response.choices[0].message

        # 2. Append the message to the messages in state
        self.state.messages.append(message)

        # 3. Handle tool calls
        if message.get("tool_calls"):
            tool_call = message["tool_calls"][0]
            tool_call_id = tool_call["id"]
            tool_call_name = tool_call["function"]["name"]
            tool_call_args = json.loads(tool_call["function"]["arguments"])

            # 4. Check for tool calls in the response and handle them. If the tool call
            #    is a CopilotKit action, we return the response to CopilotKit to handle
            if tool_call_name in [
                action["function"]["name"] for action in self.state.copilotkit.actions
            ]:
                logger.debug("Tool call is a CopilotKit action")
                return "route_end"

            logger.debug("Tool call is not a CopilotKit action")
            # 5. Otherwise, we handle the tool call on the backend
            if tool_call_name == "generate_invoice":
                try:
                    updated_invoice_data = tool_call_args["invoice"]
                    self.state.invoice = Invoice(**updated_invoice_data)
                    logger.debug(f"Updated invoice: {self.state.invoice}")

                    self.state.messages.append({
                        "role": "tool",
                        "content": "Invoice updated successfully.",
                        "tool_call_id": tool_call_id
                    })
                    logger.debug("Added tool response to messages")
                except Exception as e:
                    logger.error(f"Error updating invoice state: {e}")
                    self.state.messages.append({
                        "role": "tool",
                        "content": f"Error updating invoice: {str(e)}",
                        "tool_call_id": tool_call_id
                    })
                    return "route_end"

            elif tool_call_name == "generate_customer_details":
                try:
                    updated_customer_data = tool_call_args["customer"]
                    self.state.invoice.customer = Customer(**updated_customer_data)
                    logger.debug(f"Updated customer: {self.state.invoice.customer}")

                    self.state.messages.append({
                        "role": "tool",
                        "content": "Customer details updated successfully.",
                        "tool_call_id": tool_call_id
                    })
                    logger.debug("Added tool response to messages")
                except Exception as e:
                    logger.error(f"Error updating customer details: {e}")
                    self.state.messages.append({
                        "role": "tool",
                        "content": f"Error updating customer details: {str(e)}",
                        "tool_call_id": tool_call_id
                    })
                    return "route_end"

            else:
                logger.warning(f"Unknown tool call: {tool_call_name}")
                self.state.messages.append({
                    "role": "tool",
                    "content": f"Unknown tool call: {tool_call_name}",
                    "tool_call_id": tool_call_id
                })
                return "route_end"

        # 8. If there are no tool calls, return to the end route
        return "route_end"

    @listen("route_end")
    async def end(self):
        """
        End the flow.
        """
