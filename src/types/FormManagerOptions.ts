import type { MessageCreateOptions, MessageEditOptions } from "discord.js";

import type { FormEntry } from "./FormEntry.js";
import type { OneToFiveElements } from "./OneToFiveElements.js";

/**
 * The manager options.
 *
 * @interface FormManagerOptions
 */
export interface FormManagerOptions {
    /**
     * The form entries. The array is limited to maximum 5 elements.
     * This limit is enforced by Discord's modal component system, which allows
     * up to 5 top-level components per modal.
     *
     * Supported component types:
     * - `text_input`: TextInputBuilder - short or paragraph text input
     * - `string_select`: StringSelectMenuBuilder - predefined selection options
     * - `file_upload`: FileUploadBuilder - file upload (1-10 files)
     *
     * Each component is automatically wrapped with a LabelBuilder to display
     * the label and optional description.
     *
     * @type {OneToFiveElements<FormEntry>}
     */
    formEntries: OneToFiveElements<FormEntry>;

    /**
     * The label used for the button component.
     *
     * @type {string}
     */
    buttonLabel: string;

    /**
     * The title of the form modal.
     *
     * @type {string}
     */
    formTitle: string;

    /**
     * The message sent with the button component.
     *
     * @type {(string | MessageCreateOptions)}
     */
    introductionMessage?: string | MessageCreateOptions;

    /**
     * The message sent when a form is submitted.
     *
     * @type {(string | MessageEditOptions)}
     */
    formResponseWhenSubmitted: string | MessageEditOptions;

    /**
     * Whether the form should stay in the DM or not, to allow users to submit answers again or not.
     *
     * @type {boolean}
     * @memberof FormManagerOptions
     */
    canRetakeForm?: boolean;
}
