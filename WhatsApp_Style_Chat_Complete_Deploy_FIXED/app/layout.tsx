import "./globals.css";
export const metadata={title:"ChatWave",description:"Production WhatsApp-style real-time chat"};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}