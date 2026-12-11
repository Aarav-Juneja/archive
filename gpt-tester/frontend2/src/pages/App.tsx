import "@css/styles.css";
import Dropdown from "../components/Dropdown";
import { io } from "socket.io-client";
import { useEffect, useState } from "react";
import Markdown from "../components/Markdown";
import SetInfo from "../components/SetInfo";

const ai_opts = ["ChatGPT", "Claude", "Gemini"];
const subjOptions = ["Math", "Science", "History", "English"];

const token = (): string => {
    const t = localStorage.getItem("token");
    if (!t) {
        localStorage.setItem("token", Math.random().toString(36).substring(7));
    }
    return localStorage.getItem("token")!;
};

const socket = io("/", {
    auth: {
        token: token(),
    },
});

export default function App() {
    const [aiResponses, setAIResponses] = useState<{ [key: string]: string }>({
        ChatGPT: "",
        Claude: "",
        Gemini: "",
    });
    const [questions, setQuestions] = useState<string>("");
    const [error, setError] = useState<string>("");
    const [resData, setResData] = useState<any>("");

    useEffect(() => {
        socket.on("connect", () => {
            console.log("Connected to server");
            socket.emit("chat message", "Hello from the client!");
        });

        socket.on("chat message", (msg: string) => {
            console.log("Message from server: ", msg);
        });

        socket.on("api response", (response: { [key: string]: string }) => {
            console.log("API Response: ", response);
            setAIResponses(response);
        });

        socket.on("gen_questions", (response: string) => {
            console.log("Generated Questions: ", response);
            setQuestions(response);
        });

        socket.on("error", (err: string) => {
            console.log("Error: ", err);
            setError(err);
        });

        socket.on("res_data", (data: any) => {
            console.log("Data: ", data);
            setResData(data);
        });

        socket.on("disconnect", () => {
            console.log("Disconnected from server");
        });
        return () => {
            socket.disconnect();
        };
    }, []);

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const form = e.currentTarget;
        const formData = new FormData(form);
        const ai_to_test = formData.getAll("ai_to_test") as string[];
        console.log(questions, ai_to_test);
        fetch("/process", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ questions, ai_to_test, token: token() }),
        })
            .then((res) => res.text())
            .then((data) => console.log(data));
    };

    const handleGenerate = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const form = e.currentTarget;
        const formData = new FormData(form);
        const subject = formData.get("subject") as string;
        const ai_to_test = formData.getAll("ai_to_test") as string[];
        console.log(subject, ai_to_test);
        if (ai_to_test.length === 0) {
            setError("Please select an AI to test");
            return;
        } else if (!subject) {
            setError("Please enter a subject");
            return;
        }
        fetch("/generate", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                subject,
                ai_to_test: ai_to_test[0],
                token: token(),
            }),
        })
            .then((res) => res.text())
            .then((data) => console.log(data));
    };

    return (
        <div className="">
            <h1 className="text-4xl mb-6 p-2 mt-2 ml-5">AI Benchmark</h1>
            {error && (
                <div role="alert" className="alert alert-error w-7/12 ml-7 mb-3">
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="stroke-current shrink-0 h-6 w-6"
                        fill="none"
                        viewBox="0 0 24 24"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                    </svg>
                    <span>{error}.</span>
                </div>
            )}
            <div className="grid grid-cols-2 justify-evenly gap-12 gap-y-4 px-32">
                <div className="p-5 w-11/12">
                    <form action="" method="get" onSubmit={handleGenerate}>
                        <div>
                            {/* <select name="ai" className="select select-bordered w-full max-w-xs mb-3" multiple>
                    <option disabled selected value="E400">Choose an AI to Test</option>
                    {ai_opts.map((opt) => (
                        <option key={opt} value={opt}>{opt}</option>
                    ))}
                </select> */}
                            <Dropdown
                                options={ai_opts}
                                input
                                inpName="ai_to_test"
                                descriptionText="Select Gen AI Enging"
                            />
                            {/* <label
                                htmlFor="subject"
                                className="label label-text text-lg"
                            >
                                Subject:{" "}
                            </label> */}
                            {/* <input
                                name="subject"
                                required
                                className="input input-bordered"
                                id="subject"
                            /> */}
                            <Dropdown
                                options={subjOptions}
                                input
                                inpName="subject"
                                descriptionText="Choose A Subject"
                            />
                            <br />

                            <button className="btn btn-neutral mt-2" type="submit">
                                Generate Questions
                            </button>
                        </div>
                    </form>
                </div>

                <div className="bg-base-300 pt-1 p-6 rounded-md h-fit">
                    <label className="form-control">
                        <span className="label label-text text-lg">Questions</span>
                        <textarea
                            className="textarea textarea-bordered h-72 leading-6"
                            placeholder={
                                "1. How many stars are in the sky? \n2. How long does it take the earth to rotate?"
                            }
                            name="questions"
                            onChange={(e) => setQuestions(e.target.value)}
                            value={questions}
                        ></textarea>
                    </label>
                </div>
                <form onSubmit={handleSubmit} className="p-5">
                    <h1 className="text-2xl mb-2">Generate Responses</h1>
                    <Dropdown
                        options={ai_opts}
                        input
                        multiple
                        inpName="ai_to_test"
                        descriptionText="Select AI(s) to Test"
                    />
                    <button className="btn btn-neutral mt-2" type="submit">
                        Test AI(s)!
                    </button>
                </form>
                <div className="bg-base-200 p-5 rounded-md">
                    <h2 className="text-2xl">Responses</h2>
                    <div className="mt-4">
                        {Object.entries(aiResponses).map(
                            ([ai, response], i) =>
                                response && (
                                    <div key={i} className="border p-4">
                                        <h3 className="text-lg">{ai}</h3>
                                        <Markdown text={response} />
                                    </div>
                                )
                        )}
                    </div>
                </div>
            </div>
            <div>
                <form
                    method="POST"
                    className="form-control w-80"
                    encType="multipart/form-data"
                    action="/processUpload"
                    target="transFrame"
                >
                    <label htmlFor="file" className="label label-text text-xl mb-2">
                        Upload a CSV
                    </label>
                    <input
                        type="file"
                        id="file"
                        name="file"
                        accept="text/csv"
                        required
                        className="file-input file-input-bordered mb-2 w-64"
                    />
                    <input type="hidden" name="token" value={token()} />

                    <Dropdown
                        options={ai_opts}
                        input
                        multiple
                        inpName="ai_to_test"
                        descriptionText="Select AI(s) to Test"
                    />

                    <button type="submit" className="btn w-24">
                        Upload
                    </button>
                </form>
                <iframe name="transFrame" id="transFrame" className="hidden"></iframe>
            </div>
            <div>
                <SetInfo resData={resData} />
            </div>
        </div>
    );
}
