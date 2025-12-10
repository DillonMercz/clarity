"use client"

import * as React from "react"
import { X } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

interface TagInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange" | "value"> {
    value: string[]
    onChange: (value: string[]) => void
    placeholder?: string
}

export function TagInput({ value = [], onChange, placeholder, className, ...props }: TagInputProps) {
    const [inputValue, setInputValue] = React.useState("")

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Enter" || e.key === "," || e.key === "Tab") {
            e.preventDefault()
            addTag(inputValue)
        } else if (e.key === "Backspace" && !inputValue && value.length > 0) {
            removeTag(value.length - 1)
        }
    }

    const addTag = (tag: string) => {
        const trimmed = tag.trim()
        if (trimmed && !value.includes(trimmed)) {
            onChange([...value, trimmed])
            setInputValue("")
        }
    }

    const removeTag = (index: number) => {
        onChange(value.filter((_, i) => i !== index))
    }

    const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
        e.preventDefault()
        const pastedData = e.clipboardData.getData("text")
        const tags = pastedData.split(/[,;\n]/).map(t => t.trim()).filter(t => t)

        if (tags.length > 0) {
            const newTags = [...value]
            tags.forEach(tag => {
                if (!newTags.includes(tag)) {
                    newTags.push(tag)
                }
            })
            onChange(newTags)
        }
    }

    return (
        <div className={cn("flex flex-wrap gap-2 p-2 border rounded-md bg-background focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 max-h-32 overflow-y-auto", className)}>
            {value.map((tag, index) => (
                <Badge key={index} variant="secondary" className="gap-1 pr-1">
                    {tag}
                    <button
                        type="button"
                        onClick={() => removeTag(index)}
                        className="hover:bg-muted p-0.5 rounded-full"
                    >
                        <X className="h-3 w-3" />
                        <span className="sr-only">Remove {tag}</span>
                    </button>
                </Badge>
            ))}
            <Input
                {...props}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                onPaste={handlePaste}
                onBlur={() => addTag(inputValue)}
                className="flex-1 border-0 p-0 h-6 focus-visible:ring-0 min-w-[120px]"
                placeholder={value.length === 0 ? placeholder : ""}
            />
        </div>
    )
}
