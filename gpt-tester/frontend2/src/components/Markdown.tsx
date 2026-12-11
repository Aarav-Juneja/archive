import Markdown from "react-markdown";
import rehypeKatex from "rehype-katex";
import remarkMath from "remark-math";
import "katex/dist/katex.min.css";

export default function ({ text }: { text: string }) {
    return (
        <Markdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>
            {text.replaceAll("\\[", "$$").replaceAll("\\]", "$$")}
        </Markdown>
    );
}
