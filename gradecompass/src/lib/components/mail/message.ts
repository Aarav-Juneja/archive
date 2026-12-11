export const srcdoc = (content: string, openNewTabInstruction: string) => `<!DOCTYPE html>
<html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
            html {
                font-family: Inter, sans-serif;
                font-size: 15px;
                line-height: 1.6;
                color: #0f172a;
                overflow-wrap: break-word;
            }

            body {
                margin: 0;
                padding: 1rem;
            }

            p {
                margin: 0 0 1em;
            }

            h1, h2, h3, h4, h5, h6 {
                margin: 1.2em 0 0.5em;
                line-height: 1.3;
                font-weight: 600;
            }

            h1 { font-size: 1.6em; }
            h2 { font-size: 1.4em; }
            h3 { font-size: 1.2em; }
            h4, h5, h6 { font-size: 1em; }

            ul, ol {
                margin: 0 0 1em;
                padding-left: 1.5em;
            }

            li {
                margin-bottom: 0.25em;
            }

            hr {
                margin: 1.5em 0;
                height: 2px;
                background: #e2e8f0;
                border: 0;
            }

            blockquote {
                margin: 1em 0;
                padding: 0.25em 1.25em;
                border-left: 3px solid #cbd5e1;
                color: #475569;
                font-style: italic;
            }

            code {
                background-color: #f1f5f9;
                padding: 0.15em 0.35em;
                border-radius: 0.25em;
                font-size: 0.9em;
            }

            pre {
                padding: 1em;
                background: #f1f5f9;
                border: 1px solid #e2e8f0;
                border-radius: 0.375em;
                overflow-x: auto;
                white-space: pre-wrap;
            }

            pre code {
                background: none;
                padding: 0;
            }

            img {
                max-width: 100%;
                height: auto;
                border-radius: 0.375em;
            }

            .image {
                display: table;
                clear: both;
                text-align: center;
                margin: 1em auto;
            }

            .image img {
                display: block;
                margin: 0 auto;
            }

            .image > figcaption {
                display: table-caption;
                caption-side: bottom;
                color: #64748b;
                background-color: #f8fafc;
                padding: 0.5em;
                font-size: 0.8em;
            }

            .image-style-side {
                float: right;
                margin-left: 1.5em;
                max-width: 50%;
            }

            .image-style-align-left {
                float: left;
                margin-right: 1.5em;
            }

            .image-style-align-right {
                float: right;
                margin-left: 1.5em;
            }

            table {
                border-collapse: collapse;
                width: 100%;
                margin: 1em 0;
            }

            th, td {
                border: 1px solid #e2e8f0;
                padding: 0.5em 0.75em;
                text-align: left;
            }

            th {
                font-weight: 600;
                background: #f8fafc;
            }

            .text-tiny { font-size: 0.7em; }
            .text-small { font-size: 0.85em; }
            .text-big { font-size: 1.4em; }
            .text-huge { font-size: 1.8em; }

            .marker-yellow { background-color: hsl(60, 97%, 73%); }
            .marker-green { background-color: hsl(120, 93%, 68%); }
            .marker-pink { background-color: hsl(345, 96%, 73%); }
            .marker-blue { background-color: hsl(201, 97%, 72%); }
            .pen-red { color: hsl(0, 85%, 49%); }
            .pen-green { color: hsl(112, 100%, 27%); }

            a {
                position: relative;
                color: #2563eb;
                text-decoration: underline;
                text-underline-offset: 0.15em;
            }

            a::before {
                content: "Open the link in a new tab (${openNewTabInstruction})";
                position: absolute;
                bottom: calc(100% + 0.5rem);
                left: 50%;
                transform: translateX(-50%);
                background-color: #333;
                color: white;
                padding: 0.25rem;
                border-radius: 0.25rem;
                font-size: 0.8rem;
                white-space: normal;
                max-width: 12rem;
                width: max-content;
                text-align: center;
                opacity: 0;
                visibility: hidden;
                transition: opacity 0.2s;
                pointer-events: none;
            }

            a:focus::before,
            a:active::before,
            a:hover::before {
                opacity: 1;
                visibility: visible;
            }

        </style>
    </head>
    <body>
        ${content}
    </body>
</html>`;
