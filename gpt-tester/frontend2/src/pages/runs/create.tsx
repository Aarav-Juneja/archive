import clsx from "clsx";
import { useState } from "react";
import { Form, useLoaderData, useSearchParams } from "react-router-dom";

export default function Create() {
    const gpts = useLoaderData() as Array<{ id: number; name: string }>;
    const urlData = useSearchParams();

    const [gptId, setGptId] = useState(urlData[0].get("gptID") || 0);

    return (
        <Form className="w-1/2 mx-auto" method="POST">
            <h1>Test Runs</h1>
            {/* API needs test id and ai list */}
            ID: <input type="text" className="input input-bordered" defaultValue={urlData[0].get("id") || undefined} />
            <ul className="menu rounded-box w-56">
                {gpts.map((gpt: any) => (
                    <li key={gpt.id}>
                        <button className={clsx(gptId == gpt.id && "active")} onClick={() => setGptId(gpt.id)}>
                            {gpt.name}
                        </button>
                    </li>
                ))}
            </ul>
            <input type="hidden" name="gptId" value={gptId} />
            <button className="btn" type="submit">
                Run!
            </button>
        </Form>
    );
}

Create.loader = async () => {
    console.log("Create.loader");

    // return await fetch("/api/gpts");
    // return { runs: [] };
    return [
        { id: 1, name: "Test 1" },
        { id: 2, name: "Test 2" },
    ];
};

Create.action = async ({ request }: { request: Request }) => {
    return await fetch("/runs/create", {
        method: "POST",
        body: await request.formData(),
    });

    return { runs: [] };
};
