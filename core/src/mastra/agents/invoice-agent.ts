import { openai } from "@ai-sdk/openai";
import { Agent } from "@mastra/core/agent";
import { LibSQLStore } from "@mastra/libsql";
import { Memory } from "@mastra/memory";
import { invoiceTool } from "../tools/invoice-tool";
export const invoiceAgent = new Agent({
    name: 'Invoice Agent',
    instructions: `
        You are a helpful invoice assistant that provides accurate invoice information.
        When asked to create or modify the invoice:
        1. Generate a new name, company, email and phone number for the invoice
        2. Provide a brief summary of changes (2 sentences max)

        The structure of your response should be similar to the following:
            name: "Branden Silva",
            company: "Ambition",
            email: "branden@ambition.studio",
            phone: "555-555-5555",
  `,
    model: openai('gpt-4o-mini'),
    memory: new Memory({
        storage: new LibSQLStore({
            url: 'file:../mastra.db', // path is relative to the .mastra/output directory
        }),
    }),
    tools: { invoiceTool },
});