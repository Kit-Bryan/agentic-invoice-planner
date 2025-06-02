import "@/styles/globals.css";
import { CopilotKit } from "@copilotkit/react-core";
import { StagewiseToolbar } from "@stagewise/toolbar-next";
import type { AppProps } from "next/app";
import { Roboto } from "next/font/google";

const roboto = Roboto({
  subsets: ["latin"],
  weight: ["100", "300", "400", "500", "700", "900"],
});


export default function App({ Component, pageProps }: AppProps) {
  const runtimeUrl = process.env.NEXT_PUBLIC_COPILOTKIT_RUNTIME_URL
  const agentName = process.env.NEXT_PUBLIC_COPILOTKIT_AGENT_NAME
  return (
    <CopilotKit
      runtimeUrl="/api/copilotkit"
      agent="invoice_agent"
    >
      <div className={roboto.className}>
      {process.env.NODE_ENV === 'development' && (
          <StagewiseToolbar />
        )}
        <Component {...pageProps} />
      </div>
    </CopilotKit>
  );
}
