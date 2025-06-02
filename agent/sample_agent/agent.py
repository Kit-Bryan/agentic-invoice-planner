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

from copilotkit.crewai import copilotkit_stream, CopilotKitState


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

    invoice: Invoice = Invoice(
        payment_methods=[PaymentMethod.BANK_TRANSFER],
        items=[
            Item(
                name="Brake Pad Set",
                description="Replacement front & rear pads (installed)",
                qty=2,
                amount=25.0,
            ),
            Item(
                name="Drivetrain Cleaning Service",
                description="Degreasing, scrubbing, re-lubrication",
                qty=1,
                amount=40.0,
            ),
        ],
        note="",
        tax_rate=10,
        customer=Customer(
            name="Daniel Tan",
            company="MLK",
            email="daniel@mlk.studio",
            phone="015-235-8262",
        ),
        due_date="6/5/2025",
    )

GENERATE_NOTE_AND_DUE_DATE_TOOL = {
    "type": "function",
    "function": {
        "name": "generate_note_and_due_date",
        "description": "Generate details such as note to customer and due date for the invoice",
    },
    "parameters": {
        "type": "object",
        "properties": {
            "note": {"type": "string", "description": "The note to the customer"},
            "due_date": {"type": "string", "description": "The due date of the invoice. The format should be DD/MM/YYYY"},
        },
    },
}

GENERATE_CUSTOMER_DETAILS_TOOL = {
    "type": "function",
    "function": {
        "name": "generate_customer_details",
        "description": "Generate customer details for the invoice",
        "parameters": {
            "type": "object",
            "properties": {
                "customer": {
                    "type": "object",
                    "properties": {
                        "name": {
                            "type": "string",
                            "description": "The name of the customer",
                        },
                        "company": {
                            "type": "string",
                            "description": "The company of the customer",
                        },
                        "email": {
                            "type": "string",
                            "description": "The email of the customer",
                        },
                        "phone": {
                            "type": "string",
                            "description": "The phone of the customer",
                        },
                    },
                },
            },
        },
    },
}


GENERATE_INVOICE_TOOL = {
    "type": "function",
    "function": {
        "name": "generate_invoice",
        "description": " ".join(
            """
        Generate or modify an existing invoice for the user.
        When creating a new invoice, specify all fields.
        When modifying, only fill optional fields if they need changes.
        Do not remove the current state of the invoice, only if told to do so.
        """.split()
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "invoice": {
                    "type": "object",
                    "properties": {
                        "payment_methods": {
                            "type": "string",
                            "description": "The payment method for the invoice",
                            "enum": [method.value for method in PaymentMethod],
                        },
                        "items": {
                            "type": "array",
                            "description": "The items for the invoice",
                            "required": ["name", "description", "qty", "amount"],
                            "items": {
                                "type": "object",
                                "properties": {
                                    "name": {
                                        "type": "string",
                                        "description": "The name of the item",
                                    },
                                    "description": {
                                        "type": "string",
                                        "description": "The description of the item",
                                    },
                                    "qty": {
                                        "type": "number",
                                        "description": "The quantity of the item",
                                    },
                                    "amount": {
                                        "type": "number",
                                        "description": "The amount of the item",
                                    },
                                },
                            },
                        },
                        "note": {
                            "type": "string",
                            "description": "The note for the invoice",
                        },
                        "tax_rate": {
                            "type": "number",
                            "description": "The tax rate for the invoice. 10.0 is 10%",
                        },
                        "customer": {
                            "type": "object",
                            "description": "The customer for the invoice",
                            "properties": {
                                "name": {"type": "string", "description": "The name of the customer"},
                                "company": {"type": "string", "description": "The company of the customer"},
                                "email": {"type": "string", "description": "The email of the customer"},
                                "phone": {"type": "string", "description": "The phone of the customer"},
                            },
                        },
                    },
                    "required": ["payment_methods", "items", "tax_rate", "customer"],
                },
            },
            "required": ["invoice"],
        },
    },
}

tools = [GENERATE_INVOICE_TOOL, GENERATE_CUSTOMER_DETAILS_TOOL, GENERATE_NOTE_AND_DUE_DATE_TOOL]

tool_handlers = {
    "get_weather": lambda args: f"The weather for {args['location']} is 70 degrees, clear skies, 45% humidity, 5 mph wind, and feels like 72 degrees."
    # your tool handler here
}


class SampleAgentFlow(Flow[AgentState]):
    """
    This is a sample flow that uses the CopilotKit framework to create a chat agent.
    """

    @start()
    @listen("route_follow_up")
    async def start_flow(self):
        """
        This is the entry point for the flow.
        """

    @router(start_flow)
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
        system_prompt = f"""
        You are a helpful assistant that generates invoices for the user.
        This is the current state of the invoice: {self.state.model_dump_json(indent=2)}
        Do not remove the current state of the invoice, only if told to do so.
        
        The invoice is a JSON object with the following fields:
        - customer: The customer for the invoice
        - payment_method: The payment method for the invoice
        - items: The items for the invoice
        - tax_rate: The tax rate for the invoice. 10.0 is 10%
        - note: The note for the invoice
        
        The items are an array of objects with the following fields:
        - name: The name of the item
        - description: The description of the item
        - qty: The quantity of the item
        - amount: The amount of the item
        
        The customer is an object with the following fields:
        - name: The name of the customer
        - company: The company of the customer
        - email: The email of the customer
        - phone: The phone of the customer
        
        The payment method is a string with the following values:
        One of {[payment_method.value for payment_method in PaymentMethod]}
        
        Use the generate_invoice tool to modify payment methods, items, or tax rate for the user.
        Use the generate_customer_details tool to modify customer details for the user such as name, company, email, or phone.
        Use the generate_note_and_due_date tool to modify the note for the invoice and due date for the invoice.
        """

        print(system_prompt + "\n\n")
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
                    GENERATE_INVOICE_TOOL,
                    GENERATE_CUSTOMER_DETAILS_TOOL,
                    GENERATE_NOTE_AND_DUE_DATE_TOOL,
                ],
                # 1.3 Disable parallel tool calls to avoid race conditions,
                #     enable this for faster performance if you want to manage
                #     the complexity of running tool calls in parallel.
                parallel_tool_calls=False,
                stream=True,
            )
        )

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
                return "route_end"

            # 5. Otherwise, we handle the tool call on the backend
            handler = tool_handlers[tool_call_name]
            result = handler(tool_call_args)

            # 6. Append the result to the messages in state
            self.state.messages.append(
                {"role": "tool", "content": result, "tool_call_id": tool_call_id}
            )

            # 7. Return to the follow up route to continue the conversation
            return "route_follow_up"

        # 8. If there are no tool calls, return to the end route
        return "route_end"

    @listen("route_end")
    async def end(self):
        """
        End the flow.
        """
