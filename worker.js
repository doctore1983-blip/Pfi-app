export default {
  async fetch(request, env) {
    const cors = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    };
    if (request.method === "OPTIONS") return new Response(null, { headers: cors });
    if (request.method !== "POST") return new Response("Worker PFI Activ!", { status: 200, headers: cors });

    try {
      const url = new URL(request.url);
      const body = await request.json();

      if (url.pathname === "/scan-bon") {
        if (!env.GEMINI_API_KEY) {
          return new Response(JSON.stringify({ error: "Lipseste GEMINI_API_KEY in Cloudflare" }), { status: 500, headers: { ...cors, "Content-Type": "application/json" } });
        }
        const prompt = 'Extrage datele de pe acest bon fiscal/factura din Romania strict JSON valid: {"data":"YYYY-MM-DD","furnizor":"","cui":"","nr_doc":"","suma":0.00,"tip":"auto|medical|altele"}';
        const host = ["generativelanguage", "googleapis", "com"].join(".");
        const geminiUrl = "https://" + host + "/v1beta/models/gemini-2.5-flash:generateContent?key=" + encodeURIComponent(env.GEMINI_API_KEY);
        const gRes = await fetch(geminiUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }, { inline_data: { mime_type: "image/jpeg", data: body.base64Data } }] }],
            generationConfig: { responseMimeType: "application/json" }
          })
        });
        return new Response(await gRes.text(), { status: gRes.status, headers: { ...cors, "Content-Type": "application/json" } });
      }

      const brevoHost = ["api", "brevo", "com"].join(".");
      const brevoRes = await fetch("https://" + brevoHost + "/v3/smtp/email", {
        method: "POST",
        headers: {
          "accept": "application/json",
          "api-key": env.BREVO_API_KEY,
          "content-type": "application/json"
        },
        body: JSON.stringify({
          sender: { name: body.pfiName || "Contabilitate PFI", email: "moise_cristian001@yahoo.com" },
          replyTo: { email: body.replyTo || "moise_cristian001@yahoo.com" },
          to: [{ email: body.toEmail, name: body.clientName || body.toEmail }],
          subject: body.subject,
          htmlContent: body.htmlContent,
          attachment: body.pdfBase64 ? [{ content: body.pdfBase64, name: body.pdfName || "Document_PFI.pdf" }] : undefined
        })
      });

      return new Response(await brevoRes.text(), {
        status: brevoRes.status,
        headers: { ...cors, "Content-Type": "application/json" }
      });
    } catch (err) {
      return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: { ...cors, "Content-Type": "application/json" } });
    }
  }
};
