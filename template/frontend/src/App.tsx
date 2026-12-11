import { io } from "socket.io-client";
import "@css/index.css";
import Nav from "./Nav";
import { useEffect, useRef, useState } from "react";
import { useImmer } from "use-immer";
import { initStore, ssrVal } from "../ssr";

const socket = io("/", {
    autoConnect: false,
});

function App({ store }) {
    // const
    const [buzzState, setBuzzState] = useState(false);

    initStore(store);

    useEffect(() => {
        socket.connect();

        socket.on("connect", () => {
            console.log("Connected to the server");
        });

        return () => {
            socket.disconnect();
        };
    }, []);

    return (
        <div tabIndex={0}>
            <Nav />
            {buzzState && <p>Secret Value: {ssrVal("token")}</p>}
            <button onClick={() => setBuzzState(!buzzState)}>Toggle Buzz</button>
        </div>
    );
}

export default App;
