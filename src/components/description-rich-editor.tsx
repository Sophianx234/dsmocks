"use client";

import Highlight from "@tiptap/extension-highlight";
import Subscript from "@tiptap/extension-subscript";
import Superscript from "@tiptap/extension-superscript";
import TextAlign from "@tiptap/extension-text-align";
import { TextStyleKit } from "@tiptap/extension-text-style";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useEffect } from "react";
import {
  MdCode,
  MdFormatAlignCenter,
  MdFormatAlignJustify,
  MdFormatAlignLeft,
  MdFormatAlignRight,
  MdFormatBold,
  MdFormatClear,
  MdFormatColorFill,
  MdFormatColorText,
  MdFormatIndentDecrease,
  MdFormatIndentIncrease,
  MdFormatItalic,
  MdFormatListBulleted,
  MdFormatListNumbered,
  MdFormatQuote,
  MdFormatStrikethrough,
  MdFormatTextdirectionRToL,
  MdFormatUnderlined,
  MdSubscript,
  MdSuperscript,
  MdUnfoldMore,
} from "react-icons/md";

interface DescriptionRichEditorProps {
  value: string;
  resetSeed?: number;
  onChange: (html: string, plainText: string) => void;
}

const TEXT_COLOR_SWATCHES = [
  { label: "Atelier Ink", value: "#141820" },
  { label: "D smocks Cobalt", value: "#0656BE" },
  { label: "Savannah Ochre", value: "#B45309" },
  { label: "Emerald Weave", value: "#15803D" },
  { label: "Terracotta", value: "#C83232" },
] as const;

export default function DescriptionRichEditor({
  value,
  resetSeed = 0,
  onChange,
}: DescriptionRichEditorProps) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
      }),
      TextStyleKit,
      Highlight.configure({ multicolor: true }),
      TextAlign.configure({
        types: ["heading", "paragraph"],
      }),
      Subscript,
      Superscript,
    ],
    content: value,
    onUpdate: ({ editor: ed }) => {
      onChange(ed.getHTML(), ed.getText());
    },
  });

  // Sync editor content when parent resets or duplicates the product draft
  useEffect(() => {
    if (!editor || resetSeed === 0) return;
    editor.commands.setContent(value, { emitUpdate: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor, resetSeed]);

  const editorSnapshot = useEditorState({
    editor,
    selector: ({ editor: ed }) => {
      if (!ed) {
        return {
          bold: false,
          italic: false,
          underline: false,
          strike: false,
          blockquote: false,
          code: false,
          h1: false,
          h2: false,
          orderedList: false,
          bulletList: false,
          subscript: false,
          superscript: false,
          highlight: false,
          blockType: "normal",
          fontSize: "13px",
          fontFamily: "sans",
          textAlign: "left",
          color: "#141820",
        };
      }

      const blockType = ed.isActive("heading", { level: 1 })
        ? "h1"
        : ed.isActive("heading", { level: 2 })
          ? "h2"
          : ed.isActive("heading", { level: 3 })
            ? "h3"
            : "normal";

      const textStyleAttrs = ed.getAttributes("textStyle") as {
        fontSize?: string;
        fontFamily?: string;
        color?: string;
      };

      const rawFamily = textStyleAttrs.fontFamily ?? "";
      const fontFamily = rawFamily.includes("Instrument Serif")
        ? "serif"
        : rawFamily.includes("IBM Plex Mono")
          ? "mono"
          : "sans";

      const textAlign = ed.isActive({ textAlign: "center" })
        ? "center"
        : ed.isActive({ textAlign: "right" })
          ? "right"
          : ed.isActive({ textAlign: "justify" })
            ? "justify"
            : "left";

      return {
        bold: ed.isActive("bold"),
        italic: ed.isActive("italic"),
        underline: ed.isActive("underline"),
        strike: ed.isActive("strike"),
        blockquote: ed.isActive("blockquote"),
        code: ed.isActive("code"),
        h1: ed.isActive("heading", { level: 1 }),
        h2: ed.isActive("heading", { level: 2 }),
        orderedList: ed.isActive("orderedList"),
        bulletList: ed.isActive("bulletList"),
        subscript: ed.isActive("subscript"),
        superscript: ed.isActive("superscript"),
        highlight: ed.isActive("highlight"),
        blockType,
        fontSize: textStyleAttrs.fontSize ?? "13px",
        fontFamily,
        textAlign,
        color: textStyleAttrs.color ?? "#141820",
      };
    },
  });

  const snap = editorSnapshot ?? {
    bold: false,
    italic: false,
    underline: false,
    strike: false,
    blockquote: false,
    code: false,
    h1: false,
    h2: false,
    orderedList: false,
    bulletList: false,
    subscript: false,
    superscript: false,
    highlight: false,
    blockType: "normal",
    fontSize: "13px",
    fontFamily: "sans",
    textAlign: "left",
    color: "#141820",
  };

  const btnClass = (active: boolean) =>
    `inline-flex size-7 cursor-pointer items-center justify-center rounded-[2px] text-[13px] transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none ${
      active
        ? "bg-primary/[0.11] font-semibold text-primary"
        : "text-[#2b313b] hover:bg-[#eef1f6] hover:text-[#141820]"
    }`;

  const cycleTextColor = () => {
    if (!editor) return;
    const idx = TEXT_COLOR_SWATCHES.findIndex(
      (s) => s.value.toLowerCase() === snap.color.toLowerCase(),
    );
    const next =
      TEXT_COLOR_SWATCHES[(idx + 1) % TEXT_COLOR_SWATCHES.length].value;
    editor.chain().focus().setColor(next).run();
  };

  const cycleTextAlign = () => {
    if (!editor) return;
    const order = ["left", "center", "right", "justify"] as const;
    const idx = order.indexOf(snap.textAlign as (typeof order)[number]);
    const next = order[(idx + 1) % order.length];
    editor.chain().focus().setTextAlign(next).run();
  };

  return (
    <div className="overflow-hidden rounded-[3px] border border-[#e2e6ee] bg-surface transition-colors focus-within:border-primary">
      {/* 2-Row Formatting Toolbar matching reference layout */}
      <div className="flex flex-col gap-1.5 border-b border-[#eff2f6] bg-[#fafbfc] px-3 py-2">
        {/* Toolbar Row 1 */}
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            title="Bold"
            aria-label="Bold"
            aria-pressed={snap.bold}
            onClick={() => editor?.chain().focus().toggleBold().run()}
            className={btnClass(snap.bold)}
          >
            <MdFormatBold className="size-4.5" />
          </button>

          <button
            type="button"
            title="Italic"
            aria-label="Italic"
            aria-pressed={snap.italic}
            onClick={() => editor?.chain().focus().toggleItalic().run()}
            className={btnClass(snap.italic)}
          >
            <MdFormatItalic className="size-4.5" />
          </button>

          <button
            type="button"
            title="Underline"
            aria-label="Underline"
            aria-pressed={snap.underline}
            onClick={() => editor?.chain().focus().toggleUnderline().run()}
            className={btnClass(snap.underline)}
          >
            <MdFormatUnderlined className="size-4.5" />
          </button>

          <button
            type="button"
            title="Strikethrough"
            aria-label="Strikethrough"
            aria-pressed={snap.strike}
            onClick={() => editor?.chain().focus().toggleStrike().run()}
            className={btnClass(snap.strike)}
          >
            <MdFormatStrikethrough className="size-4.5" />
          </button>

          <button
            type="button"
            title="Blockquote"
            aria-label="Blockquote"
            aria-pressed={snap.blockquote}
            onClick={() => editor?.chain().focus().toggleBlockquote().run()}
            className={btnClass(snap.blockquote)}
          >
            <MdFormatQuote className="size-4.5" />
          </button>

          <button
            type="button"
            title="Inline Code"
            aria-label="Inline code"
            aria-pressed={snap.code}
            onClick={() => editor?.chain().focus().toggleCode().run()}
            className={btnClass(snap.code)}
          >
            <MdCode className="size-4.5" />
          </button>

          <button
            type="button"
            title="Heading 1"
            aria-label="Heading 1"
            aria-pressed={snap.h1}
            onClick={() =>
              editor?.chain().focus().toggleHeading({ level: 1 }).run()
            }
            className={`${btnClass(snap.h1)} px-1.5 font-mono text-[11.5px] font-bold`}
          >
            H<sub className="text-[9px]">1</sub>
          </button>

          <button
            type="button"
            title="Heading 2"
            aria-label="Heading 2"
            aria-pressed={snap.h2}
            onClick={() =>
              editor?.chain().focus().toggleHeading({ level: 2 }).run()
            }
            className={`${btnClass(snap.h2)} px-1.5 font-mono text-[11.5px] font-bold`}
          >
            H<sub className="text-[9px]">2</sub>
          </button>

          <button
            type="button"
            title="Numbered List"
            aria-label="Numbered list"
            aria-pressed={snap.orderedList}
            onClick={() => editor?.chain().focus().toggleOrderedList().run()}
            className={btnClass(snap.orderedList)}
          >
            <MdFormatListNumbered className="size-4.5" />
          </button>

          <button
            type="button"
            title="Bulleted List"
            aria-label="Bulleted list"
            aria-pressed={snap.bulletList}
            onClick={() => editor?.chain().focus().toggleBulletList().run()}
            className={btnClass(snap.bulletList)}
          >
            <MdFormatListBulleted className="size-4.5" />
          </button>

          <button
            type="button"
            title="Subscript"
            aria-label="Subscript"
            aria-pressed={snap.subscript}
            onClick={() => editor?.chain().focus().toggleSubscript().run()}
            className={btnClass(snap.subscript)}
          >
            <MdSubscript className="size-4.5" />
          </button>

          <button
            type="button"
            title="Superscript"
            aria-label="Superscript"
            aria-pressed={snap.superscript}
            onClick={() => editor?.chain().focus().toggleSuperscript().run()}
            className={btnClass(snap.superscript)}
          >
            <MdSuperscript className="size-4.5" />
          </button>

          <button
            type="button"
            title="Align Left / Outdent"
            aria-label="Align left"
            onClick={() => editor?.chain().focus().setTextAlign("left").run()}
            className={btnClass(false)}
          >
            <MdFormatIndentDecrease className="size-4" />
          </button>

          <button
            type="button"
            title="Indent / Blockquote"
            aria-label="Indent"
            onClick={() =>
              editor?.chain().focus().sinkListItem("listItem").run()
            }
            className={btnClass(false)}
          >
            <MdFormatIndentIncrease className="size-4" />
          </button>

          <button
            type="button"
            title="Toggle Right Alignment"
            aria-label="Toggle right alignment"
            onClick={() =>
              editor
                ?.chain()
                .focus()
                .setTextAlign(snap.textAlign === "right" ? "left" : "right")
                .run()
            }
            className={btnClass(snap.textAlign === "right")}
          >
            <MdFormatTextdirectionRToL className="size-4" />
          </button>

          {/* Block Style Selector ("Normal ⇅") */}
          <div className="relative ml-1 inline-flex items-center">
            <select
              aria-label="Block format"
              value={snap.blockType}
              onChange={(e) => {
                if (!editor) return;
                const val = e.target.value;
                if (val === "h1") {
                  editor.chain().focus().setHeading({ level: 1 }).run();
                } else if (val === "h2") {
                  editor.chain().focus().setHeading({ level: 2 }).run();
                } else if (val === "h3") {
                  editor.chain().focus().setHeading({ level: 3 }).run();
                } else {
                  editor.chain().focus().setParagraph().run();
                }
              }}
              className="h-7 cursor-pointer appearance-none rounded-[2px] bg-transparent pr-5 pl-1.5 text-[12px] font-semibold text-[#141820] hover:bg-[#eef1f6] focus:outline-none"
            >
              <option value="normal">Normal</option>
              <option value="h1">Heading 1</option>
              <option value="h2">Heading 2</option>
              <option value="h3">Heading 3</option>
            </select>
            <MdUnfoldMore className="pointer-events-none absolute right-0.5 size-3.5 text-[#5c6574]" />
          </div>
        </div>

        {/* Toolbar Row 2 */}
        <div className="flex flex-wrap items-center gap-1.5">
          {/* Font Size Selector ("Normal ⇅") */}
          <div className="relative inline-flex items-center">
            <select
              aria-label="Text size"
              value={snap.fontSize}
              onChange={(e) => {
                if (!editor) return;
                const val = e.target.value;
                if (val === "13px") {
                  editor.chain().focus().unsetFontSize().run();
                } else {
                  editor.chain().focus().setFontSize(val).run();
                }
              }}
              className="h-7 cursor-pointer appearance-none rounded-[2px] bg-transparent pr-5 pl-1.5 text-[12px] font-semibold text-[#141820] hover:bg-[#eef1f6] focus:outline-none"
            >
              <option value="12px">Small</option>
              <option value="13px">Normal</option>
              <option value="15px">Medium</option>
              <option value="18px">Large</option>
            </select>
            <MdUnfoldMore className="pointer-events-none absolute right-0.5 size-3.5 text-[#5c6574]" />
          </div>

          {/* Text Color Cycle ("A") */}
          <button
            type="button"
            title="Cycle text color"
            aria-label="Cycle text color"
            onClick={cycleTextColor}
            className={btnClass(snap.color.toLowerCase() !== "#141820")}
          >
            <span className="relative inline-flex flex-col items-center">
              <MdFormatColorText className="size-4" />
              <span
                style={{ backgroundColor: snap.color }}
                className="h-[2px] w-3.5 rounded-full"
              />
            </span>
          </button>

          {/* Highlight Toggle */}
          <button
            type="button"
            title="Highlight text"
            aria-label="Highlight text"
            aria-pressed={snap.highlight}
            onClick={() =>
              editor
                ?.chain()
                .focus()
                .toggleHighlight({ color: "#DBEAFE" })
                .run()
            }
            className={btnClass(snap.highlight)}
          >
            <MdFormatColorFill className="size-4" />
          </button>

          {/* Font Family Selector ("Sans Serif ⇅") */}
          <div className="relative inline-flex items-center">
            <select
              aria-label="Font family"
              value={snap.fontFamily}
              onChange={(e) => {
                if (!editor) return;
                const val = e.target.value;
                if (val === "serif") {
                  editor
                    .chain()
                    .focus()
                    .setFontFamily("var(--font-plus-jakarta-sans), sans-serif")
                    .run();
                } else if (val === "mono") {
                  editor
                    .chain()
                    .focus()
                    .setFontFamily("var(--font-ibm-plex-mono), monospace")
                    .run();
                } else {
                  editor.chain().focus().unsetFontFamily().run();
                }
              }}
              className="h-7 cursor-pointer appearance-none rounded-[2px] bg-transparent pr-5 pl-1.5 text-[12px] font-semibold text-[#141820] hover:bg-[#eef1f6] focus:outline-none"
            >
              <option value="sans">Sans Serif</option>
              <option value="serif">Instrument Serif</option>
              <option value="mono">IBM Plex Mono</option>
            </select>
            <MdUnfoldMore className="pointer-events-none absolute right-0.5 size-3.5 text-[#5c6574]" />
          </div>

          {/* Text Alignment Cycle */}
          <button
            type="button"
            title={`Text alignment (${snap.textAlign})`}
            aria-label="Cycle text alignment"
            onClick={cycleTextAlign}
            className={btnClass(snap.textAlign !== "left")}
          >
            {snap.textAlign === "center" ? (
              <MdFormatAlignCenter className="size-4" />
            ) : snap.textAlign === "right" ? (
              <MdFormatAlignRight className="size-4" />
            ) : snap.textAlign === "justify" ? (
              <MdFormatAlignJustify className="size-4" />
            ) : (
              <MdFormatAlignLeft className="size-4" />
            )}
          </button>

          {/* Clear All Formatting ("Tx") */}
          <button
            type="button"
            title="Clear formatting"
            aria-label="Clear formatting"
            onClick={() =>
              editor?.chain().focus().unsetAllMarks().clearNodes().run()
            }
            className={btnClass(false)}
          >
            <MdFormatClear className="size-4" />
          </button>
        </div>
      </div>

      {/* Editable ProseMirror Surface */}
      <EditorContent
        editor={editor}
        className="px-3.5 py-3 text-[13px] leading-[1.68] text-[#4a5260] [&_.ProseMirror]:min-h-[135px] [&_.ProseMirror]:outline-none [&_.ProseMirror_blockquote]:my-2 [&_.ProseMirror_blockquote]:border-l-2 [&_.ProseMirror_blockquote]:border-primary [&_.ProseMirror_blockquote]:pl-3 [&_.ProseMirror_blockquote]:italic [&_.ProseMirror_code]:rounded-[2px] [&_.ProseMirror_code]:bg-[#f1f3f7] [&_.ProseMirror_code]:px-1.5 [&_.ProseMirror_code]:py-0.5 [&_.ProseMirror_code]:font-mono [&_.ProseMirror_code]:text-[12px] [&_.ProseMirror_h1]:mb-1.5 [&_.ProseMirror_h1]:font-serif [&_.ProseMirror_h1]:text-[22px] [&_.ProseMirror_h1]:leading-tight [&_.ProseMirror_h1]:text-[#141820] [&_.ProseMirror_h2]:mb-1 [&_.ProseMirror_h2]:text-[16px] [&_.ProseMirror_h2]:font-semibold [&_.ProseMirror_h2]:text-[#141820] [&_.ProseMirror_h3]:mb-1 [&_.ProseMirror_h3]:text-[14px] [&_.ProseMirror_h3]:font-semibold [&_.ProseMirror_h3]:text-[#141820] [&_.ProseMirror_ol]:my-1.5 [&_.ProseMirror_ol]:list-decimal [&_.ProseMirror_ol]:pl-5 [&_.ProseMirror_p+p]:mt-2 [&_.ProseMirror_ul]:my-1.5 [&_.ProseMirror_ul]:list-disc [&_.ProseMirror_ul]:pl-5"
      />
    </div>
  );
}
