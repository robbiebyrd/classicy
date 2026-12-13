import type { Meta, StoryObj } from "@storybook/react-vite";
import { useRef, useState } from "react";
import { fn } from "storybook/test";
import { ClassicyButton } from "@/SystemFolder/SystemResources/Button/ClassicyButton";
import {
	ClassicyRichTextEditor,
	type ClassicyRichTextEditorMethods,
} from "./ClassicyRichTextEditor";

/**
 * An editor for formatted text, saved as Markdown, with a toolbar for the
 * common styles. Use it where `ClassicyTextEditor`'s plain text is not enough.
 *
 * SimpleText uses it for Markdown files.
 */
const meta = {
	title: "Controls/RichTextEditor",
	component: ClassicyRichTextEditor,
	args: { onChangeFunc: fn() },
} satisfies Meta<typeof ClassicyRichTextEditor>;

export default meta;
type Story = StoryObj<typeof meta>;
// For the stories that draw the component themselves in `render` and ignore
// the args: typed against the component (every arg optional), not
// `typeof meta`, which would demand its required props as story args.
type RenderStory = StoryObj<typeof ClassicyRichTextEditor>;

/**
 * A Markdown document with a heading, bold text and a block quote. Use the
 * toolbar or type Markdown shortcuts (`# `, `> `, `**bold**`); each edit
 * reports the new Markdown through `onChangeFunc` (see the Actions panel).
 */
export const Default: Story = {
	args: {
		content: [
			"# Welcome to Classicy",
			"",
			"A **Markdown** editor styled for Mac OS 8.",
			"",
			"> Blockquotes, headings, and shortcuts all work.",
		].join("\n"),
	},
};

/**
 * Markdown's named character references decode to their characters: the
 * document is written `Caf&eacute; &amp; bar &copy; 1998`. A reference that
 * names no character stays as written.
 */
export const NamedCharacterReferences: Story = {
	args: {
		content: [
			"Caf&eacute; &amp; bar &copy; 1998",
			"",
			"Fish &notachar; chips",
		].join("\n"),
	},
};

const ImperativeEditor = () => {
	const editorRef = useRef<ClassicyRichTextEditorMethods>(null);
	const [saved, setSaved] = useState("");
	return (
		<div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
			<div style={{ display: "flex", gap: 8 }}>
				<ClassicyButton
					onClickFunc={() =>
						editorRef.current?.setMarkdown("## Replaced\n\nNew document text.")
					}
				>
					Replace Text
				</ClassicyButton>
				<ClassicyButton
					onClickFunc={() => setSaved(editorRef.current?.getMarkdown() ?? "")}
				>
					Read Markdown
				</ClassicyButton>
			</div>
			<ClassicyRichTextEditor
				editorRef={editorRef}
				content={"Edit me, then click **Read Markdown**."}
			/>
			{saved && <pre>{saved}</pre>}
		</div>
	);
};

/**
 * `content` is only read on mount, so a document that changes later is
 * replaced through `editorRef` (`setMarkdown`), and read back with
 * `getMarkdown`.
 */
export const ImperativeAccess: RenderStory = {
	render: () => <ImperativeEditor />,
};
