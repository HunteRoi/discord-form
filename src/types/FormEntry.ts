import type {
    FileUploadComponentData,
    StringSelectMenuComponentData,
    TextInputComponentData,
} from "discord.js";

/**
 * Base interface for all form entries.
 * Defines common properties across different component types.
 *
 * @interface FormEntryBase
 * @template T The type of the parsed answer
 */
export interface FormEntryBase<T> {
    /**
     * The unique identifier for this form entry.
     *
     * @type {string}
     * @memberof FormEntryBase
     */
    customId: string;

    /**
     * The label displayed to the user.
     * For text inputs and file uploads: shown in the label component
     * For select menus: shown in the label component
     *
     * @type {string}
     * @memberof FormEntryBase
     */
    label: string;

    /**
     * Optional description to provide additional context.
     * Max 100 characters. Displayed under the label.
     *
     * @type {string}
     * @memberof FormEntryBase
     */
    description?: string;

    /**
     * The parser function to transform the response(s) to the proper type.
     *
     * @memberof FormEntryBase
     */
    parser: (answer: string | string[]) => T;

    /**
     * The parsed answer with proper typing.
     *
     * @type {T}
     * @memberof FormEntryBase
     */
    answer?: T;

    /**
     * The raw value(s) of the entry as returned by Discord.
     *
     * @type {(string | string[])}
     * @memberof FormEntryBase
     */
    raw?: string | string[];
}

/**
 * A form entry using a text input component.
 * Supports short (single-line) or paragraph (multi-line) input styles.
 */
export interface TextInputFormEntry
    extends FormEntryBase<string | number | boolean>,
        Omit<TextInputComponentData, "label" | "value" | "customId" | "type"> {
    /**
     * The component type identifier.
     *
     * @type {'text_input'}
     * @memberof TextInputFormEntry
     */
    componentType: "text_input";

    /**
     * The expected response type after parsing.
     *
     * @type {('string' | 'number' | 'boolean')}
     * @memberof TextInputFormEntry
     */
    responseType: "string" | "number" | "boolean";
}

/**
 * A form entry using a string select menu component.
 * Allows users to choose from a predefined list of options.
 */
export interface StringSelectMenuFormEntry
    extends FormEntryBase<string | string[]>,
        Omit<
            StringSelectMenuComponentData,
            "customId" | "options" | "type" | "channel_types"
        > {
    /**
     * The component type identifier.
     *
     * @type {'string_select'}
     * @memberof StringSelectMenuFormEntry
     */
    componentType: "string_select";

    /**
     * The available options for selection.
     * Must contain between 1 and 25 options.
     *
     * @type {Array<{ label: string; value: string; description?: string; emoji?: string }>}
     * @memberof StringSelectMenuFormEntry
     */
    options: Array<{
        label: string;
        value: string;
        description?: string;
        emoji?: string;
        default?: boolean;
    }>;

    /**
     * The expected response type.
     * 'string' for single select, 'string_array' for multi-select.
     *
     * @type {('string' | 'string_array')}
     * @memberof StringSelectMenuFormEntry
     */
    responseType: "string" | "string_array";
}

/**
 * A form entry using a file upload component.
 * Allows users to upload one or more files.
 */
export interface FileUploadFormEntry
    extends FormEntryBase<string | string[]>,
        Omit<FileUploadComponentData, "customId" | "type"> {
    /**
     * The component type identifier.
     *
     * @type {'file_upload'}
     * @memberof FileUploadFormEntry
     */
    componentType: "file_upload";

    /**
     * The expected response type.
     * 'file_url' for single, 'file_urls' for multiple files.
     *
     * @type {('file_url' | 'file_urls')}
     * @memberof FileUploadFormEntry
     */
    responseType: "file_url" | "file_urls";
}

/**
 * Union type for all possible form entries.
 *
 * Supported component types:
 * - text_input: TextInputBuilder (short or paragraph text)
 * - string_select: StringSelectMenuBuilder (predefined options)
 * - file_upload: FileUploadBuilder (file uploads)
 */
export type FormEntry =
    | TextInputFormEntry
    | StringSelectMenuFormEntry
    | FileUploadFormEntry;
