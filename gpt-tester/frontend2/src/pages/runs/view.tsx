import { useLoaderData } from "react-router-dom";

interface IRun {
    id: number;
    AIModelsTested: {
        id: number;
        name: string;
    }[];
    test: {
        id: number;
        name: string;
    };
    Responses: {
        id: number;
        question: {
            id: number;
            question: string;
            answers: {
                id: number;
                answer: string;
            }[];
        };
        selectedAnswerId: number;
    }[];
    testId: number;
    status: string;
    date: string;
}

export default function View() {
    const runData: IRun = (useLoaderData() as IRun[])[0];
    console.log(runData);

    return (
        <div>
            <h1 className="font-bold">Test Runs</h1>
            <h2 className="">Test: {runData.test.name}</h2>
            Tested Models:{" "}
            {runData.AIModelsTested.map((model, i) => (
                <div key={model.name}>{model.name}</div>
            ))}
            {/* Show the questions using daisyui + tailwind */}
            <h2>Questions</h2>
            {runData.Responses.map((v, i) => (
                <div key={v.id}>
                    <h3>{v.question.question}</h3>
                    {v.question.answers.map((answer, j) => (
                        <div key={answer.answer}>
                            <input
                                type="radio"
                                id={answer.answer}
                                name={v.question.question}
                                className="radio"
                                checked={v.selectedAnswerId == answer.id}
                                readOnly
                            />
                            <label htmlFor={answer.answer}>{answer.answer}</label>
                        </div>
                    ))}
                </div>
            ))}
        </div>
    );
}

View.loader = async ({ params }: { params: { [key: string]: any } }) => {
    return await fetch("/runs/view?id=" + params.id);
};
