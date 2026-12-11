import { Form } from "react-router-dom";

export default function Home() {
    return (
        <div className="w-full h-full flex items-center justify-center">
            <h1 className="text-2xl">Home</h1>
            <Form className="w-1/4 h-1/2 m-auto p-2" method="POST" action="/logout">
                <button type="submit" className="btn btn-nuetral btn-md">
                    Logout
                </button>
            </Form>
        </div>
    );
}

Home.loader = async ({ request }: any) => {
    const res = await fetch(request);

    console.log(res);

    return res;
};
