import { MdEmail } from "react-icons/md";
import { FaKey } from "react-icons/fa";
import { Form, redirect, useActionData } from "react-router-dom";

export default function Login() {
    const actionData = useActionData() as string;
    return (
        <Form className="w-1/4 h-1/2 m-auto p-2" method="POST">
            <h1 className="text-2xl mb-4">Login</h1>
            {actionData && <p className="text-red-500">{actionData}</p>}
            <label className="input input-bordered flex items-center gap-2 mb-2">
                <MdEmail />
                <input type="email" className="grow" placeholder="Email" autoComplete="email" name="email" required />
            </label>
            <label className="input input-bordered flex items-center gap-2 mb-3">
                <FaKey />

                <input
                    type="password"
                    className="grow"
                    placeholder="*******"
                    required
                    name="password"
                    autoComplete="current-password"
                />
            </label>
            <button type="submit" className="btn btn-nuetral btn-md">
                Submit
            </button>
        </Form>
    );
}

Login.action = async ({ request, params }: any) => {
    const res = await fetch(request);

    console.log(res);

    if (res.status === 200) {
        return redirect("/home");
    }

    return res;
};
