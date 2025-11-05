import { useGenerateInvoicePDF } from "@/components/hooks";
import { useCoAgent, useCoAgentStateRender, useCopilotAction } from "@copilotkit/react-core";
import { CopilotSidebar, useCopilotChatSuggestions } from "@copilotkit/react-ui";
import "@copilotkit/react-ui/styles.css";
import React, { useEffect, useState } from "react";

enum PaymentMethod {
  CASH = "Cash",
  CREDIT_CARD = "Credit Card",
  BANK_TRANSFER = "Bank Transfer"
}

export default function Home() {
  // const initialInvoice = {
  //   customer: {
  //     name: "Daniel Tan",
  //     company: "MLK",
  //     email: "daniel@mlk.studio",
  //     phone: "015-235-8262",
  //   },
  //   dueDate: "6/5/2025",
  //   // note: "",
  //   items: [
  //     {
  //       name: "Brake Pad Set",
  //       description: "Replacement front & rear pads (installed)",
  //       qty: 2,
  //       amount: 18.0,
  //     },
  //     {
  //       name: "Drivetrain Cleaning Service",
  //       description: "Degreasing, scrubbing, re-lubrication",
  //       qty: 1,
  //       amount: 40.0,
  //     },
  //     {
  //       name: "LED Handlebar Lights",
  //       description: "Weatherproof, includes installation",
  //       qty: 1,
  //       amount: 25.0,
  //     },
  //   ],
  //   taxRate: 0.1,
  //   paymentMethods: [PaymentMethod.CASH, PaymentMethod.CREDIT_CARD, PaymentMethod.BANK_TRANSFER],
  // }
  // const [invoice, setInvoice] = useState(initialInvoice);



  type AgentState = {
    invoice: {
      customer: {
        name: string;
        company: string;
        email: string;
        phone: string;
      };
      payment_methods: string[];
      items: {
        name: string;
        description: string;
        qty: number;
        amount: number;
      }[];
      note: string;
      tax_rate: number;
      due_date: string;
    };
  };

  const { state, setState } = useCoAgent<AgentState>({
    name: "invoice_agent",
    initialState: {
      invoice: {
        customer: {
          name: "Daniel Tan",
          company: "MLK",
          email: "daniel@mlk.studio",
          phone: "015-235-8262",
        },
        payment_methods: [PaymentMethod.CASH],
        items: [
          {
            name: "Brake Pad Set",
            description: "Replacement front & rear pads (installed)",
            qty: 2,
            amount: 25.0,
          },
          {
            name: "Drivetrain Cleaning Service",
            description: "Degreasing, scrubbing, re-lubrication",
            qty: 1,
            amount: 40.0,
          },
        ],
        tax_rate: 10,
        note: "",
        due_date: "6/5/2025",
      },
    },
  });
  const subtotal = state.invoice.items.reduce((sum, item) => sum + item.amount * item.qty, 0);
  const tax = +(subtotal * state.invoice.tax_rate / 100).toFixed(2);
  const total = +(subtotal + tax).toFixed(2);

  // useCoAgentStateRender({
  //   name: "generate_invoice",
  //   render: ({ state }: { state: AgentState }) => {
  //     if (!state.invoice) return null;
  //     return <div>Items: {state.invoice.items.map((item) => item.name).join(", ")} Payment Methods: {state.invoice.payment_methods.join(", ")}</div>;
  //   },
  // });

  // useCopilotChatSuggestions({
  //   instructions: `
  //   You are an expert invoice generator. Only suggest improvements to the following aspects of the user's invoice:

  //   When making suggestions, consider:
  //   1. Items (the list, names, and sets/reps/duration)
  //   2. Payment Methods (the list, names, and sets/reps/duration)
  //   3. Note (the step-by-step instructions)

  //   Current invoice details:
  //   - Items: ${state.invoice.items.map(e => `${e.name} (${e.qty})`).join('; ')}
  //   - Payment Methods: ${state.invoice.payment_methods.join(', ')}
  //   - Note: ${state.invoice.note}

  //   Provide 2-3 specific, actionable suggestions to improve ONLY the items, payment methods, and note to customer.
  //   `,
  // },[state.invoice])

  useCopilotAction({
    name: "generate_customer_details",
    description: "Call this action to generate customer details.",
    parameters: [
      {
        name: "customer", type: "object", description: "Customer details",
        attributes: [
          { name: "name", type: "string", description: "Customer name" },
          { name: "company", type: "string", description: "Customer company" },
          { name: "email", type: "string", description: "Customer email" },
          { name: "phone", type: "string", description: "Customer phone" },
        ]
      },
    ],
    renderAndWaitForResponse: ({ args, respond, status }) => {
      if (status !== "executing") return <></>;
      const customer = args.customer || {};
      return (
        <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6 max-w-sm mx-auto flex flex-col items-center">
          <div className="mb-4 w-full">
            <div className="text-gray-500 text-xs font-semibold uppercase mb-2 tracking-wider">Confirm Customer Details</div>
            <div className="font-bold mb-1">Name: {customer.name}</div>
            <div className="font-bold mb-1">Company: {customer.company}</div>
            <div className="font-bold mb-1">Email: {customer.email}</div>
            <div className="font-bold">Phone: {customer.phone}</div>
          </div>
          <button
            className="mt-2 w-full px-4 py-2 cursor-pointer bg-green-600 hover:bg-green-700 text-white font-semibold rounded-lg transition-colors shadow"
            onClick={() => {
              setState({
                invoice: {
                  ...state.invoice,
                  customer: customer,
                },
              });
              respond("APPROVED");
            }}
            disabled={status !== "executing"}
          >
            Approve
          </button>
          <button
            className="mt-2 w-full px-4 py-2 cursor-pointer bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg transition-colors shadow"
            onClick={() => respond("CANCEL")}
            disabled={status !== "executing"}
          >
            Cancel
          </button>
        </div>
      );
    },
  })


  useCopilotAction({
    name: "generate_invoice",
    description: `Call this action to update items and payment methods for the invoice. 
                  Do not remove or replace any existing items or payment methods unless told to do so.`,
    parameters: [
      {
        name: "items", type: "object[]", description: "Invoice items",
        attributes: [
          { name: "name", type: "string", description: "Item name" },
          { name: "description", type: "string", description: "Item description" },
          { name: "qty", type: "number", description: "Item quantity" },
          { name: "amount", type: "number", description: "Item amount" },
        ]
      },
      {
        name: "payment_methods", type: "string[]", description: "Payment methods",
        attributes: [
          { name: PaymentMethod.CASH, type: "string", description: "Cash" },
          { name: PaymentMethod.CREDIT_CARD, type: "string", description: "Credit Card" },
          { name: PaymentMethod.BANK_TRANSFER, type: "string", description: "Bank Transfer" },
        ]
      },
    ],
    handler: ({ items, payment_methods }) => {
      console.log("Invoked generate_invoice" + JSON.stringify({ items, payment_methods }));

      setState({
        invoice: {
          ...state.invoice,
          items: items.map((item) => ({
            ...item,
          })),
          payment_methods: payment_methods,
        },
      });
      return "Invoice generated successfully";
    }
  });

  useCopilotAction({
    name: "generate_note_tax_and_due_date",
    description: "Call this action to generate a note to the customer.",
    parameters: [
      {
        name: "note", type: "string", description: "Note to the customer"
      },
      {
        name: "due_date", type: "string", description: "Due date of the invoice. The format should be DD/MM/YYYY"
      },
      {
        name: "tax_rate", type: "number", description: "Tax rate for the invoice. 10.0 is 10%"
      },
    ],
    handler: ({ note, due_date, tax_rate }) => {
      console.log("Invoked generate_note_tax_and_due_date" + JSON.stringify({ note, due_date, tax_rate }));

      setState({
        invoice: {
          ...state.invoice,
          note: note,
          due_date: due_date,
          tax_rate: tax_rate,
        },
      });
      return "Note generated successfully";
    }
  })

  // useCopilotAction({
  //   name: "modifyInvoiceDetailsTool",
  //   description: "Call this action to update any invoice details other than items.",
  //   parameters: [
  //     {
  //       name: "customer", type: "object",
  //       attributes: [
  //         { name: "name", type: "string", description: "Customer's name" },
  //         { name: "company", type: "string", description: "Customer's company" },
  //         { name: "email", type: "string", description: "Customer's email" },
  //         { name: "phone", type: "string", description: "Customer's phone" },
  //       ],
  //     },
  //     // { name: "dueDate", type: "string", description: "Invoice due date" },
  //     // { name: "note", type: "string", description: "Invoice note" },
  //     // { name: "paymentMethods", type: "string[]", enum: ["Cash", "Credit card", "Bank Transfer"], description: "Invoice payment methods" },

  //   ],
  //   renderAndWaitForResponse: ({ status, args, respond }) => {
  //     if (status === "executing") {
  //       return (
  //         <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6 max-w-sm mx-auto flex flex-col items-center">
  //           <div className="mb-4 w-full">
  //             <div className="text-gray-500 text-xs font-semibold uppercase mb-2 tracking-wider">Confirm Invoice Update</div>
  //             <div className="font-bold mb-1">Customer Name: {args.customer.name}</div>
  //             <div className="font-bold mb-1">Customer Company: {args.customer.company}</div>
  //             <div className="font-bold mb-1">Customer Email: {args.customer.email}</div>
  //             <div className="font-bold">Customer Phone: {args.customer.phone}</div>
  //           </div>
  //           <button
  //             className="mt-2 w-full px-4 py-2 cursor-pointer bg-green-600 hover:bg-green-700 text-white font-semibold rounded-lg transition-colors shadow"
  //             onClick={() => {
  //               setInvoice((prev) => ({
  //                 ...prev,
  //                 customer: {
  //                   name: args.customer.name,
  //                   company: args.customer.company,
  //                   email: args.customer.email,
  //                   phone: args.customer.phone,
  //                 },
  //                 // dueDate: args.dueDate,
  //                 // note: args.note,
  //                 // paymentMethods: args.paymentMethods,
  //               }));
  //               respond("Confirmed")
  //             }}
  //           >
  //             Confirm
  //           </button>
  //           <button
  //             className="mt-2 w-full px-4 py-2 cursor-pointer bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg transition-colors shadow"
  //             onClick={() => {
  //               respond("Cancelled")
  //             }}
  //           >
  //             Cancel
  //           </button>
  //         </div>
  //       );
  //     }
  //     return <></>;
  //   },
  // });

  return (
    <div
      className="min-h-screen w-full"
      style={
        {
          "--copilot-kit-primary-color": "#222",
          "--copilot-kit-separator-color": "#CCC",
        } as React.CSSProperties
      }
    >
      <CopilotSidebar
        labels={{
          title: "Your assistant",
          initial: "Hello, how can I help you today?"
        }}
        clickOutsideToClose={false}
      >
        <button className="bg-green-300 absolute z-1000 text-gray-600 px-4 py-2 rounded-md font-bold border-none cursor-pointer hover:bg-green-400"
          style={{
            top: 24,
            left: 24,
          }}
          onClick={() => useGenerateInvoicePDF(state.invoice)}
        >
          Print / Download PDF
        </button>

        <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 py-8 px-2">

          <div className="bg-white rounded-2xl shadow-xl max-w-4xl w-full p-8 border-t-4 border-green-300" style={{ boxShadow: '0 4px 24px 0 rgba(0,0,0,0.08)' }}>

            {/* Header */}
            <div className="flex justify-between items-start mb-6">
              <div>
                <div className="text-gray-500 font-bold text-base mb-1">Bill To</div>
                <div className="text-2xl font-extrabold text-gray-900 mb-1">{state.invoice.customer.name}</div>
                <div className="flex flex-wrap items-center gap-2 text-gray-600 text-sm">
                  <span>{state.invoice.customer.company}</span>
                  <span>·</span>
                  <span>{state.invoice.customer.email}</span>
                  <span>·</span>
                  <span>{state.invoice.customer.phone}</span>
                </div>
              </div>
              <div className="text-right">
                <div className="text-gray-500 font-bold text-base mb-1">Due Date</div>
                <div className="text-2xl font-extrabold text-green-600">{state.invoice.due_date}</div>
              </div>
            </div>
            {/* Table */}
            <table className="w-full text-sm mb-6">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 font-bold text-gray-700 uppercase">Product or service</th>
                  <th className="text-left py-2 font-bold text-gray-700 uppercase">Description</th>
                  <th className="text-center py-2 px-5 font-bold text-gray-700 uppercase">Qty</th>
                  <th className="text-right py-2 px-5 font-bold text-gray-700 uppercase">Amount</th>
                  <th className="text-right py-2 px-5 font-bold text-gray-700 uppercase">Total</th>
                </tr>
              </thead>
              <tbody>
                {state.invoice.items.map((item, idx) => (
                  <tr key={idx} className="border-b last:border-b-0">
                    <td className="py-2 pr-4 font-medium text-gray-900">{item.name}</td>
                    <td className="py-2 text-gray-700">{item.description}</td>
                    <td className="py-2 text-center text-gray-400 font-semibold">{item.qty}</td>
                    <td className="py-2 text-center text-gray-400 font-semibold">${item.amount.toFixed(2)}</td>
                    <td className="py-2 text-center text-gray-400 font-semibold">${(item.qty * item.amount).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {/* Payment summary */}
            <div className="flex flex-col sm:flex-row justify-between gap-8 mb-2">
              <div className="w-80">
                <div className="font-bold text-gray-700 uppercase mb-2">Payment Methods</div>
                <div className="flex gap-2 mb-4 flex-wrap">
                  {state.invoice.payment_methods.map((method) => (
                    <span
                      key={method}
                      className="bg-green-100 text-green-800 rounded-full px-4 py-1 text-sm font-bold shadow-sm"
                    >
                      {method}
                    </span>
                  ))}
                </div>
                <div className="font-bold text-gray-700 uppercase mb-1">Note to customer</div>
                <div className="text-gray-400 text-sm text-base min-h-[24px] w-full">
                  <textarea className="w-full h-38 text-black p-2 border border-gray-300 rounded-md" value={state.invoice.note} onChange={(e) => setState({ ...state, invoice: { ...state.invoice, note: e.target.value } })} />
                </div>
              </div>
              <div className="w-full sm:w-64 mt-auto">
                <div className="flex justify-between py-1 text-gray-700">
                  <span>Tax ({state.invoice.tax_rate}%)</span>
                  <span className="font-bold">${tax.toFixed(2)}</span>
                </div>
                <div className="flex justify-between py-1 text-gray-700">
                  <span>Subtotal</span>
                  <span className="font-bold">${subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between py-1 text-green-700">
                  <span>Total</span>
                  <span className="font-bold">${total.toFixed(2)}</span>
                </div>
                <div className="border-t-2 border-black mt-2 mb-1"></div>
                <div className="flex justify-between py-1 text-gray-900 text-xl font-extrabold">
                  <span>Due Amount</span>
                  <span>${(total).toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

      </CopilotSidebar>
    </div>
  );
}
