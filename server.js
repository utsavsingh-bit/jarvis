
const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = 3000;

async function getAIResponse(message) {
    const response = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
        {
            method: "POST",

            headers: {
                "Content-Type": "application/json",
                "x-goog-api-key": process.env.GEMINI_API_KEY
            },

            body: JSON.stringify({
                systemInstruction: {
                    parts: [
                        {
                            text: "You are JARVIS, a helpful personal AI assistant for Utsav."
                        }
                    ]
                },
                contents: [
                    {
                        parts: [{ text: message }]
                    }
                ]
            }),

            signal: AbortSignal.timeout(30000)
        }
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error?.message || "AI request failed");
    }

    return data.candidates?.[0]?.content?.parts
        ?.map(part => part.text || "")
        .join("") || "No response generated.";
}

const server = http.createServer(async (req, res) => {

    if (req.method === "POST" && req.url === "/api/chat") {

        try {
            let body = "";

            for await (const chunk of req) {
                body += chunk;
            }

            const { message } = JSON.parse(body);

            if (typeof message !== "string" || !message.trim()) {
                res.writeHead(400, {
                    "Content-Type": "application/json"
                });

                return res.end(JSON.stringify({
                    error: "Message is required"
                }));
            }

            const reply = await getAIResponse(message);

            res.writeHead(200, {
                "Content-Type": "application/json"
            });

            res.end(JSON.stringify({ reply }));

        } catch (error) {

            console.error(error.message);

            res.writeHead(500, {
                "Content-Type": "application/json"
            });

            res.end(JSON.stringify({
                error: "Unable to generate response"
            }));
        }

        return;
    }

    const files = {
        "/": ["index.html", "text/html"],
        "/style.css": ["style.css", "text/css"],
        "/script.js": ["script.js", "application/javascript"]
    };

    const file = files[req.url];

    if (req.method === "GET" && file) {
        try {
            const content = fs.readFileSync(
                path.join(__dirname, "public", file[0])
            );

            res.writeHead(200, {
                "Content-Type": file[1]
            });

            res.end(content);

        } catch {
            res.writeHead(404);
            res.end("File not found");
        }

    } else {
        res.writeHead(404);
        res.end("Not found");
    }
});

server.listen(PORT, "127.0.0.1", () => {
    console.log(`JARVIS running at http://localhost:${PORT}`);
});
