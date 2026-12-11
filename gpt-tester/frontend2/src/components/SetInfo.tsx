import { useState } from "react";
import { FaRegTrashAlt } from "react-icons/fa";
import { useImmer } from "use-immer";
import {
    BarController,
    BarElement,
    CategoryScale,
    Chart as ChartJS,
    LinearScale,
    Title,
} from "chart.js";
import { Bar } from "react-chartjs-2";
import Dropdown from "./Dropdown";

ChartJS.register(BarController, BarElement, CategoryScale, LinearScale, Title);

interface ISetProps {
    resData?: any;
}

// const num: ENum = ["question", "optionA", "optionB", "optionC", "optionD", "answer"];

enum ENum {
    question = "question",
    optionA = "optionA",
    optionB = "optionB",
    optionC = "optionC",
    optionD = "optionD",
    answer = "answer",
}

const num = Object.values(ENum);

type ISetData = {
    [key in ENum]: string;
};

const answerChoices = ["a", "b", "c", "d"];

const token = (): string => {
    const t = localStorage.getItem("token");
    if (!t) {
        localStorage.setItem("token", Math.random().toString(36).substring(7));
    }
    return localStorage.getItem("token")!;
};

const aiOpts = ["ChatGPT", "Gemini", "Claude"];

export default function SetInfo({ resData }: Readonly<ISetProps>) {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [setData, setSetData] = useImmer<ISetData[]>([
        { question: "", answer: "", optionA: "", optionB: "", optionC: "", optionD: "" },
    ]);
    const [aiToTest, setAiToTest] = useImmer<string[]>([]);

    return (
        <div className="p-20">
            <div className="text-center">
                {setData.map((question, index) => (
                    <div>
                        <input
                            type="text"
                            placeholder="Question"
                            className="input w-1/6 max-w-xs input-bordered input-primary m-5"
                            value={question.question}
                            onChange={(e) => {
                                setSetData((setData) => {
                                    setData[index].question = e.target.value;
                                });
                            }}
                        />
                        {/* When the code's too hard to maintain this happens */}
                        <div className="w-1/2 mx-auto">
                            <h3 className="m-1 text-lg">Answer</h3>
                            <ul className="p-2 pl-5 menu w-52">
                                {num.slice(1, -1).map((opt, i) => (
                                    <div key={opt} className="">
                                        <label className="cursor-pointer label justify-start">
                                            <input
                                                type="radio"
                                                className="radio mr-4"
                                                value={opt}
                                                checked={setData[index].answer == answerChoices[i]}
                                                onChange={(e) => {
                                                    setSetData((setData) => {
                                                        setData[index].answer = answerChoices[i];
                                                    });
                                                }}
                                            />
                                            <input
                                                type="text"
                                                className="input input-bordered mx-2"
                                                placeholder={
                                                    "Option " + answerChoices[i].toUpperCase()
                                                }
                                                value={question[opt]}
                                                onChange={(e) => {
                                                    setSetData((setData) => {
                                                        setData[index][opt] = e.target.value;
                                                    });
                                                }}
                                            />
                                        </label>
                                    </div>
                                ))}
                            </ul>
                        </div>
                        <button
                            className="btn btn-secondary m-5"
                            onClick={() => {
                                setSetData((setData) => {
                                    if (setData.length == 1) {
                                        setData = [
                                            {
                                                question: "",
                                                answer: "",
                                                optionA: "",
                                                optionB: "",
                                                optionC: "",
                                                optionD: "",
                                            },
                                        ];
                                    } else {
                                        setData.splice(index, 1);
                                    }
                                });
                            }}
                        >
                            <FaRegTrashAlt />
                        </button>
                    </div>
                ))}
                <div className="w-1/2 mx-auto">
                    <Dropdown
                        options={aiOpts}
                        onChange={(checked, item) => {
                            setAiToTest((aiToTest) => {
                                checked && aiToTest.push(aiOpts[item]);
                                !checked && aiToTest.splice(aiToTest.indexOf(aiOpts[item]), 1);
                            });
                        }}
                        input
                        multiple
                    />
                </div>
                <button
                    className="btn btn-primary m-5 w-1/6"
                    onClick={() => {
                        setSetData((setData) => [
                            ...setData,
                            {
                                question: "",
                                answer: "",
                                optionA: "",
                                optionB: "",
                                optionC: "",
                                optionD: "",
                            },
                        ]);
                    }}
                >
                    Add Question
                </button>
                <button
                    type="button"
                    className="btn btn-secondary m-5 w-1/6"
                    disabled={isSubmitting}
                    onClick={() => {
                        fetch("/processManual", {
                            method: "POST",
                            headers: {
                                "Content-Type": "application/json",
                            },
                            body: JSON.stringify({
                                qData: setData.map((data) => num.map((key) => data[key])),
                                token: token(),
                                ai_to_test: aiToTest,
                            }),
                        });
                    }}
                >
                    Submit
                </button>
            </div>
            <div>
                <h1 className="text-2xl">Response</h1>
                {resData && (
                    <div>
                        <pre>{JSON.stringify(resData, null, 2)}</pre>
                    </div>
                )}
                {resData?.length > 0 && (
                    <Bar
                        options={{
                            responsive: true,
                            plugins: {
                                title: {
                                    display: true,
                                    text: "Correct Answers",
                                    font: {
                                        size: 20,
                                    },
                                },
                            },
                        }}
                        data={{
                            labels: ["Control", ...resData.map((data: any) => data.ai)],
                            datasets: [
                                {
                                    label: "Correct Answers",
                                    data: [
                                        resData[0].len,
                                        ...resData.map((data: any) => data.numCorrect),
                                    ],
                                    backgroundColor: "rgba(255, 99, 132, 0.5)",
                                },
                            ],
                        }}
                    />
                )}
            </div>
        </div>
    );
}
