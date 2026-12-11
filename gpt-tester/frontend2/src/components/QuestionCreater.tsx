import { FaRegTrashAlt } from "react-icons/fa";
import { type Updater } from "use-immer";
import { BarController, BarElement, CategoryScale, Chart as ChartJS, LinearScale, Title } from "chart.js";

ChartJS.register(BarController, BarElement, CategoryScale, LinearScale, Title);

interface ISetProps {
    setData: ISetData[];
    setSetData: Updater<ISetData[]>;
}

enum ENum {
    id = "id",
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

export default function QuestionCreater({ setData, setSetData }: Readonly<ISetProps>) {
    // const [setData, setSetData] = useImmer<ISetData[]>([
    //     { id: crypto.randomUUID(), question: "", answer: "", optionA: "", optionB: "", optionC: "", optionD: "" },
    // ]);

    return (
        <div className="mx-auto text-center">
            {setData.map((question, index) => (
                <div key={question.id}>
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
                            {num.slice(2, -1).map((opt, i) => (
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
                                            placeholder={"Option " + answerChoices[i].toUpperCase()}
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
                                    return [
                                        {
                                            id: crypto.randomUUID(),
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
        </div>
    );
}
