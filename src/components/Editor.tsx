"use client";
import { indentWithTab } from "@codemirror/commands";
import { javascript } from "@codemirror/lang-javascript";
import { python } from "@codemirror/lang-python";
import { HighlightStyle, indentUnit, syntaxHighlighting } from "@codemirror/language";
import { Compartment, EditorState } from "@codemirror/state";
import { EditorView, keymap } from "@codemirror/view";
import { tags } from "@lezer/highlight";
import { basicSetup } from "codemirror";
import { useEffect, useRef } from "react";
import type { Lang } from "@/lib/judge/program";

const colors = HighlightStyle.define([
  { tag: [tags.keyword, tags.controlKeyword, tags.definitionKeyword], color: "#2350c8", fontWeight: "600" },
  { tag: [tags.string, tags.special(tags.string)], color: "#a3421a" },
  { tag: [tags.number, tags.bool, tags.null], color: "#8a2a7a" },
  { tag: tags.comment, color: "#62708f" },
  { tag: [tags.function(tags.variableName), tags.function(tags.definition(tags.variableName))], color: "#0b6b57" },
]);

const theme = EditorView.theme({
  "&": { height: "100%", fontSize: "14px", backgroundColor: "#fff" },
  ".cm-scroller": { fontFamily: "var(--code)", lineHeight: "1.6" },
  ".cm-gutters": { backgroundColor: "#fff", color: "#7a87a3", border: "none" },
  ".cm-activeLine, .cm-activeLineGutter": { backgroundColor: "#eef3fd" },
  "&.cm-focused": { outline: "none" },
});

type Props = { value: string; lang: Lang; label: string; onChange: (value: string) => void; onRun: () => void };

export default function Editor({ value, lang, label, onChange, onRun }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const language = useRef(new Compartment());
  const latest = useRef({ onChange, onRun });
  useEffect(() => {
    latest.current = { onChange, onRun };
  });

  useEffect(() => {
    const editor = new EditorView({
      parent: box.current!,
      state: EditorState.create({
        doc: value,
        extensions: [
          keymap.of([{ key: "Mod-Enter", run: () => (latest.current.onRun(), true) }]),
          basicSetup,
          keymap.of([indentWithTab]),
          language.current.of([]),
          syntaxHighlighting(colors),
          theme,
          EditorView.contentAttributes.of({ "aria-label": label, autocapitalize: "off", autocorrect: "off", spellcheck: "false" }),
          EditorView.updateListener.of((update) => {
            if (update.docChanged) latest.current.onChange(update.state.doc.toString());
          }),
        ],
      }),
    });
    view.current = editor;
    // Line heights are measured before the font arrives, so measure again after it.
    document.fonts.ready.then(() => editor.requestMeasure());
    return () => editor.destroy();
    // The editor is made once. Later changes of the text or language are sent to it below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const editor = view.current;
    if (editor && editor.state.doc.toString() !== value) {
      editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: value } });
    }
  }, [value]);

  useEffect(() => {
    view.current?.dispatch({
      effects: language.current.reconfigure(lang === "PYTHON" ? [python(), indentUnit.of("    ")] : [javascript(), indentUnit.of("  ")]),
    });
  }, [lang]);

  return <div ref={box} className="editor" />;
}
