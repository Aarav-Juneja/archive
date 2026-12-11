import { Form, json } from "react-router-dom";

export default function Register() {
    return (
        <div className="flex h-screen">
            <div className="mx-auto w-1/3 my-auto">
                <h1 className="text-2xl mb-4">Register</h1>
                <Form method="POST">
                    <label className="input input-bordered flex items-center gap-2 mb-2">
                        Name {/**/}
                        <input type="name" name="name" autoComplete="name" required />
                    </label>

                    <label className="input input-bordered flex items-center gap-2 mb-3">
                        Email {/**/}
                        <input type="email" name="email" autoComplete="email" required />
                    </label>
                    <label className="input input-bordered flex items-center gap-2 mb-3">
                        Password {/**/}
                        <input type="password" name="password" autoComplete="new-password" required minLength={6} />
                    </label>
                    <label className="input input-bordered flex items-center gap-2 mb-3">
                        Password (again) {/**/}
                        <input type="password" name="password2" autoComplete="new-password" required minLength={6} />
                    </label>
                    <button type="submit" className="btn">
                        Submit
                    </button>
                </Form>
            </div>
        </div>
    );
}

Register.action = async ({ request }: { request: Request }) => {
    const data = await request.clone().formData();
    if (data.get("password") !== data.get("password2")) {
        return json({ error: "Passwords do not match" });
    }
    const res = await fetch(request);

    console.log(res);

    return res;
};
