import { useLoaderData } from "react-router-dom";
import clsx from "clsx";
import {
    BarController,
    BarElement,
    CategoryScale,
    Chart as ChartJS,
    LinearScale,
    LineController,
    LineElement,
    Title,
    Tooltip,
} from "chart.js";
import "chart.js/auto";

import { Bar, Line } from "react-chartjs-2";
import { useRef } from "react";

// ChartJS.register(BarController, BarElement, CategoryScale, LinearScale, Title, Tooltip);
ChartJS.register(LineController, LineElement, CategoryScale, LinearScale, Title, Tooltip);

interface Data {
    id: number;
    name: string;
    questions: Array<{
        id: number;
        question: string;
        correctAnswerId: number;
        answers: Array<{
            id: number;
            answer: string;
        }>;
    }>;
}

interface ChartWithData {
    data: Data;
    chartValues: { [key: number]: { [gpt: string]: number } };
    chartTotals: { [key: string]: number };
}

export default function View() {
    const tData = useLoaderData() as ChartWithData;
    console.log(tData);

    const cData = tData.chartValues;
    const tD = tData.chartTotals;

    const data = tData.data;
    console.log(data);

    const ref = useRef();

    return (
        <div className="mx-auto text-center w-1/4">
            {/* <h1 className="text-2xl">View Test</h1> */}
            <h2 className="text-xl">{data.name}</h2>
            {data.questions.map(question => (
                <div key={question.id} className="border border-black p-2 my-2">
                    <h3>{question.question}</h3>
                    <ul className="menu bg-base-200 rounded-box w-56 mx-auto">
                        {question.answers.map(answer => (
                            <li
                                key={answer.id}
                                className={clsx(
                                    "flex-row justify-center rounded",
                                    question.correctAnswerId === answer.id && "bg-green-500"
                                )}
                            >
                                {answer.answer}
                            </li>
                        ))}
                    </ul>
                </div>
            ))}
            <div className="w-[70rem]">
                <Line
                    data={{
                        labels: Object.keys(cData),
                        datasets: [
                            {
                                label: "Correct Answers",
                                data: Array(Object.values(cData).length).fill(1),
                            },
                            ...Object.keys(tD).map((v, i) => ({
                                label: v,
                                data: Object.values(cData).map(x => x[v] / tD[v]),
                            })),
                        ],
                    }}
                    options={{
                        plugins: {
                            title: {
                                display: true,
                                text: "Accuracy across all tests",
                            },
                        },
                    }}
                    ref={ref}
                />
            </div>
        </div>
    );
}

View.loader = async function ({ params }: any) {
    return await fetch("/api/tests/get?id=" + params.id);
};
