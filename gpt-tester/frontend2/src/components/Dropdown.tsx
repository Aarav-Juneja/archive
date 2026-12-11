"use client";

import { useImmer } from "use-immer";

export interface DropdownProps {
    options: string[];
    multiple?: boolean;
    input?: boolean;
    inpName?: string;
    descriptionText?: string;
    onChange?: (checked: boolean, i: number) => void;
}

export default function Dropdown({
    options,
    multiple = false,
    input = false,
    inpName,
    descriptionText = "Choose an AI",
    onChange: parentOnChange,
}: Readonly<DropdownProps>) {
    const [selected, setSelected] = useImmer<boolean[]>([]);

    const onChange = (checked: boolean, i: number) => {
        if (multiple) {
            setSelected((selected) => {
                selected[i] = checked;
            });
        } else {
            setSelected((selected) => {
                selected.fill(false);
                selected[i] = checked;
            });
        }
        parentOnChange && parentOnChange(checked, i);
    };

    return (
        <div>
            {descriptionText && <h3 className="m-1 text-lg">{descriptionText}</h3>}
            <ul className="p-2 pl-5 menu w-52">
                {options.map((opt, i) => (
                    <div key={opt} className="">
                        <label className="cursor-pointer label justify-start">
                            {input &&
                                (multiple ? (
                                    <input
                                        type="checkbox"
                                        className="checkbox mr-4"
                                        name={inpName}
                                        value={opt}
                                        checked={!!selected?.[i]}
                                        onChange={(e) => onChange(e.target.checked, i)}
                                    />
                                ) : (
                                    <input
                                        type="radio"
                                        className="radio mr-4"
                                        name={inpName}
                                        value={opt}
                                        checked={!!selected?.[i]}
                                        onChange={(e) => onChange(e.target.checked, i)}
                                    />
                                ))}
                            <span className="label-text">{opt}</span>
                        </label>
                    </div>
                ))}
            </ul>
        </div>
    );
}
