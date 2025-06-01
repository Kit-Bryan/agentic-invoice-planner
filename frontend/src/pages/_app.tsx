import "@/styles/globals.css";
import { CopilotKit } from "@copilotkit/react-core";
import type { AppProps } from "next/app";
import { Roboto } from "next/font/google";

const roboto = Roboto({
  subsets: ["latin"],
  weight: ["100", "300", "400", "500", "700", "900"],
});

export default function App({ Component, pageProps }: AppProps) {
  return (
    <CopilotKit
      runtimeUrl="http://localhost:4111/copilotkit"
      agent="invoiceAgent"
    >
      <div className={roboto.className}>
        <Component {...pageProps} />
      </div>
    </CopilotKit>
  );
}
