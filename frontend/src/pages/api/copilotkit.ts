import {
    CopilotRuntime,
    OpenAIAdapter,
    copilotRuntimeNextJSPagesRouterEndpoint,
  } from '@copilotkit/runtime';
  import { NextApiRequest, NextApiResponse } from 'next';
   
   
  const handler = async (req: NextApiRequest, res: NextApiResponse) => {
    const runtime = new CopilotRuntime({
      remoteEndpoints: [
        { url: "http://localhost:8000/copilotkit" },
      ],
    });
   
    const handleRequest = copilotRuntimeNextJSPagesRouterEndpoint({
      endpoint: process.env.NEXT_PUBLIC_COPILOTKIT_RUNTIME_URL || '/api/copilotkit',
      runtime,
      serviceAdapter : new OpenAIAdapter({}),
    });
   
    return await handleRequest(req, res);
  };
   
  export default handler;