import { useCoAgent, useCopilotAction } from "@copilotkit/react-core";
import { CopilotSidebar } from "@copilotkit/react-ui";
import "@copilotkit/react-ui/styles.css";
import React, { useEffect, useState } from "react";

export default function Home() {
  const initialInvoice = {
    customer: {
      name: "Daniel Tan",
      company: "MLK",
      email: "daniel@mlk.studio",
      phone: "015-235-8262",
    },
    dueDate: "6/5/2025",
    note: "",
    items: [
      {
        name: "Brake Pad Set",
        description: "Replacement front & rear pads (installed)",
        qty: 2,
        amount: 18.0,
        total: 36.0,
      },
      {
        name: "Drivetrain Cleaning Service",
        description: "Degreasing, scrubbing, re-lubrication",
        qty: 1,
        amount: 40.0,
        total: 40.0,
      },
      {
        name: "LED Handlebar Lights",
        description: "Weatherproof, includes installation",
        qty: 1,
        amount: 25.0,
        total: 25.0,
      },
    ],
    taxRate: 0.1,
    paymentMethods: ["Cash", "Credit card", "Bank Transfer"],
  }
  const [invoice, setInvoice] = useState(initialInvoice);

  const subtotal = invoice.items.reduce((sum, item) => sum + item.total, 0);
  const tax = +(subtotal * invoice.taxRate).toFixed(2);
  const total = +(subtotal + tax).toFixed(2);

  useCopilotAction({
    name: "modifyInvoiceItemsTool",
    description: "Call this action to update any invoice items.",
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
    ],
    handler: ({items}) => {
      setInvoice((prev) => ({
        ...prev,
        items: items.map((item) => ({
          ...item,
          total: item.qty * item.amount,
        })),
      }));
    }
  });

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

        <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 py-8 px-2">

          <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full p-8 border-t-4 border-green-300" style={{ boxShadow: '0 4px 24px 0 rgba(0,0,0,0.08)' }}>

            {/* Header */}
            <div className="flex justify-between items-start mb-6">
              <div>
                <div className="text-gray-500 font-bold text-base mb-1">Bill To</div>
                <div className="text-2xl font-extrabold text-gray-900 mb-1">{invoice.customer.name}</div>
                <div className="flex flex-wrap items-center gap-2 text-gray-600 text-sm">
                  <span>{invoice.customer.company}</span>
                  <span>·</span>
                  <span>{invoice.customer.email}</span>
                  <span>·</span>
                  <span>{invoice.customer.phone}</span>
                </div>
              </div>
              <div className="text-right">
                <div className="text-gray-500 font-bold text-base mb-1">Due Date</div>
                <div className="text-2xl font-extrabold text-green-600">{invoice.dueDate}</div>
              </div>
            </div>
            {/* Table */}
            <table className="w-full text-sm mb-6">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 font-bold text-gray-300 uppercase">Product or service</th>
                  <th className="text-left py-2 font-bold text-gray-300 uppercase">Description</th>
                  <th className="text-center py-2 font-bold text-gray-300 uppercase">Qty</th>
                  <th className="text-right py-2 font-bold text-gray-300 uppercase">Amount</th>
                  <th className="text-right py-2 font-bold text-gray-300 uppercase">Total</th>
                </tr>
              </thead>
              <tbody>
                {invoice.items.map((item, idx) => (
                  <tr key={idx} className="border-b last:border-b-0">
                    <td className="py-2 font-medium text-gray-900">{item.name}</td>
                    <td className="py-2 text-gray-700">{item.description}</td>
                    <td className="py-2 text-center text-gray-400 font-semibold">{item.qty}</td>
                    <td className="py-2 text-right text-gray-400 font-semibold">${item.amount.toFixed(2)}</td>
                    <td className="py-2 text-right text-gray-400 font-semibold">${item.total.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {/* Payment summary */}
            <div className="flex flex-col sm:flex-row justify-between gap-8 mb-2">
              <div>
                <div className="font-bold text-gray-300 uppercase mb-2">Ways to pay</div>
                <div className="flex gap-2 mb-4 flex-wrap">
                  {invoice.paymentMethods.map((method) => (
                    <span
                      key={method}
                      className="bg-green-100 text-green-800 rounded-full px-4 py-1 text-sm font-bold shadow-sm"
                    >
                      {method}
                    </span>
                  ))}
                </div>
                <div className="font-bold text-gray-300 uppercase mb-1">Note to customer</div>
                <div className="text-gray-400 text-base min-h-[24px]">
                  <textarea className="w-full text-black p-2 border border-gray-300 rounded-md" value={invoice.note} onChange={(e) => setInvoice({ ...invoice, note: e.target.value })} />
                </div>
              </div>
              <div className="w-full sm:w-64 mt-4 sm:mt-0">
                <div className="flex justify-between py-1 text-gray-700">
                  <span>Tax (10%)</span>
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
