import QuestionCreater from "@/components/QuestionCreater";
import SetInfo from "@/components/SetInfo";
import { useCallback, useState } from "react";
import { useFetcher, useSubmit } from "react-router-dom";
import { useImmer } from "use-immer";

export default function Create() {
    const [setData, setSetData] = useImmer([
        { id: "1", question: "", answer: "", optionA: "", optionB: "", optionC: "", optionD: "" },
    ]);
    const submit = useSubmit();
    const submitForm = useCallback(() => {
        submit(setData, { method: "POST", encType: "application/json" });
    }, [setData, submit]);
    return (
        <div>
            <h1>Create Test</h1>
            <QuestionCreater setData={setData} setSetData={setSetData} />
            <button type="submit" onClick={submitForm} className="btn">
                Submit
            </button>
        </div>
    );
}

Create.action = async function ({ request }: { request: Request }) {
    console.log(request);

    const setData: Array<any> = await request.json();

    return await fetch("/api/tests/create", {
        method: "POST",
        body: JSON.stringify({
            setData: setData.map((item) => ({
                question: item.question,
                correct: item.answer.charCodeAt() - 97,
                options: [item.optionA, item.optionB, item.optionC, item.optionD].filter((opt) => opt !== ""),
            })),
            setName: "Test",
        }),
        headers: {
            "Content-Type": "application/json",
        },
    });
};
