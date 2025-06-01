import "@copilotkit/react-ui/styles.css";
import React, { useState } from "react";
import Image from "next/image";
import { CopilotChat, CopilotPopup, CopilotSidebar } from "@copilotkit/react-ui";
import { CopilotKit } from "@copilotkit/react-core";
import { Geist, Geist_Mono } from "next/font/google";
import { useCopilotAction } from "@copilotkit/react-core"; 
export default function Home() {
  // State for invoice data
  const [customer, setCustomer] = useState({
    name: "Branden Silva",
    company: "Ambition",
    email: "branden@ambition.studio",
    phone: "555-555-5555",
  });
  const [dueDate, setDueDate] = useState("6/15/2025");
  const [items, setItems] = useState([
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
  ]);
  const [taxRate] = useState(0.1);
  const subtotal = items.reduce((sum, item) => sum + item.total, 0);
  const tax = +(subtotal * taxRate).toFixed(2);
  const total = +(subtotal + tax).toFixed(2);
  const [payment, setPayment] = useState(0.0);
  const [note, setNote] = useState("");
  const paymentMethods = ["Cash", "Credit card", "Bank Transfer"];

  useCopilotAction({
    name: "updateCustomer",
    description: "Update the customer information for the invoice.",
    parameters: [
      { name: "name", type: "string", description: "Customer's name" },
      { name: "company", type: "string", description: "Customer's company" },
      { name: "email", type: "string", description: "Customer's email" },
      { name: "phone", type: "string", description: "Customer's phone" },
    ],
    renderAndWaitForResponse: ({ status, args, respond }) => {
      if (status === "executing") {
        return (
          <div className="">
            <p>
              Update customer to:<br />
              <b>{args.name}</b> ({args.company})<br />
              {args.email} · {args.phone}
            </p>
            <button
              className="mt-2 px-4 py-2 bg-green-500 text-white rounded"
              onClick={() => {
                setCustomer({
                  name: args.name,
                  company: args.company,
                  email: args.email,
                  phone: args.phone,
                });
                respond("Confirmed")
              }}
            >
              Confirm
            </button>
          </div>
        );
      }
      return null;
    },
  });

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
                <div className="text-2xl font-extrabold text-gray-900 mb-1">{customer.name}</div>
                <div className="flex flex-wrap items-center gap-2 text-gray-600 text-sm">
                  <span>{customer.company}</span>
                  <span>·</span>
                  <span>{customer.email}</span>
                  <span>·</span>
                  <span>{customer.phone}</span>
                </div>
              </div>
              <div className="text-right">
                <div className="text-gray-500 font-bold text-base mb-1">Due Date</div>
                <div className="text-2xl font-extrabold text-green-600">{dueDate}</div>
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
                {items.map((item, idx) => (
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
                  {paymentMethods.map((method) => (
                    <span
                      key={method}
                      className="bg-green-100 text-green-800 rounded-full px-4 py-1 text-sm font-bold shadow-sm"
                    >
                      {method}
                    </span>
                  ))}
                </div>
                <div className="font-bold text-gray-300 uppercase mb-1">Note to customer</div>
                <div className="text-gray-400 italic text-base min-h-[24px]">
                  {note || <span>Add a visible customer note here</span>}
                </div>
              </div>
              <div className="w-full sm:w-64 mt-4 sm:mt-0">
                <div className="flex justify-between py-1 text-gray-700">
                  <span>Tax (10%)</span>
                  <span className="font-bold">${tax.toFixed(2)}</span>
                </div>
                <div className="flex justify-between py-1 text-green-700">
                  <span>Total</span>
                  <span className="font-bold">${total.toFixed(2)}</span>
                </div>
                <div className="border-t-2 border-black mt-2 mb-1"></div>
                <div className="flex justify-between py-1 text-gray-900 text-xl font-extrabold">
                  <span>Due Amount</span>
                  <span>${(total - payment).toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

      </CopilotSidebar>
    </div>
  );
}
