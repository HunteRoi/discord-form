import EventEmitter from "node:events";
import {
    ActionRowBuilder,
    ButtonBuilder,
    type ButtonInteraction,
    ButtonStyle,
    type Client,
    Events,
    FileUploadBuilder,
    type Interaction,
    LabelBuilder,
    type MessageEditOptions,
    ModalBuilder,
    type ModalSubmitInteraction,
    StringSelectMenuBuilder,
    StringSelectMenuOptionBuilder,
    TextInputBuilder,
    type User,
} from "discord.js";

import { FormManagerEvents } from "./FormManagerEvents.js";
import type {
    FileUploadFormEntry,
    FormEntry,
    FormManagerOptions,
    StringSelectMenuFormEntry,
    TextInputFormEntry,
} from "./types/index.js";
import type { OneToFiveElements } from "./types/OneToFiveElements.js";

/**
 * A manager to send a form to users through DM.
 *
 * @class FormManager
 * @extends {EventEmitter}
 */
export class FormManager extends EventEmitter {
    readonly #options: FormManagerOptions;

    /**
     * The Discord client.
     *
     * @type {Client}
     * @memberof FormManager
     */
    public readonly client: Client;

    /**
     * Creates an instance of {@link FormManager}.
     * @param {Client} client
     * @param {FormManagerOptions} [options={
     *       formEntries: [],
     *       buttonLabel: 'TAKE QUIZ',
     *       formTitle: 'Quiz Form',
     *       formResponseWhenSubmitted: 'Participation registered!',
     *     }]
     */
    constructor(
        client: Client,
        options: FormManagerOptions = {
            formEntries: [],
            buttonLabel: "TAKE QUIZ",
            formTitle: "Quiz Form",
            formResponseWhenSubmitted: "Participation registered!",
        },
    ) {
        super();

        if (!client) throw new Error("You must provide a client!");
        if (!options) throw new Error("You must provide options!");
        if (!options.formEntries || options.formEntries.length === 0)
            throw new Error("You must provide form entries!");

        if (options.formEntries.length > 5) {
            console.warn(
                "You cannot have more than 5 entries. The additional will be ignored.",
            );
            options.formEntries = options.formEntries.splice(
                0,
                5,
            ) as OneToFiveElements<FormEntry>;
        }

        this.client = client;
        this.#options = options;

        this.client.on(
            Events.InteractionCreate,
            async (interaction: Interaction) => {
                if (interaction.isButton()) {
                    await this.#handleFormOpen.apply(this, [interaction]);
                } else if (interaction.isModalSubmit()) {
                    await this.#handleFormSubmit.apply(this, [interaction]);
                }
            },
        );
    }

    /**
     * Sends a button message in the user's DM.
     *
     * @param {User} user the user
     */
    public async sendFormButtonTo(user: User) {
        const openFormComponent = new ButtonBuilder()
            .setLabel(this.#options.buttonLabel)
            .setStyle(ButtonStyle.Primary)
            .setCustomId(`form-start-${user.id}`);
        const actionRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
            openFormComponent,
        );

        const message =
            !this.#options.introductionMessage ||
            typeof this.#options.introductionMessage === "string"
                ? {
                      content: this.#options.introductionMessage,
                      components: [actionRow],
                  }
                : {
                      ...this.#options.introductionMessage,
                      components: [actionRow],
                  };

        await user.send(message);
        this.emit(FormManagerEvents.sendFormButton, user);
    }

    async #handleFormOpen(interaction: ButtonInteraction) {
        const user = interaction.user;
        if (interaction.customId !== `form-start-${user.id}`) return;

        const modal = new ModalBuilder()
            .setTitle(this.#options.formTitle)
            .setCustomId(`form-${user.id}`);

        for (const entry of this.#options.formEntries) {
            const label = new LabelBuilder().setLabel(entry.label);

            if (entry.description) {
                label.setDescription(entry.description);
            }

            switch (entry.componentType) {
                case "text_input": {
                    const textEntry = entry as TextInputFormEntry;
                    const component = new TextInputBuilder()
                        .setCustomId(textEntry.customId)
                        .setStyle(textEntry.style)
                        .setRequired(textEntry.required ?? true);

                    if (textEntry.placeholder) {
                        component.setPlaceholder(textEntry.placeholder);
                    }
                    if (textEntry.minLength !== undefined) {
                        component.setMinLength(textEntry.minLength);
                    }
                    if (textEntry.maxLength !== undefined) {
                        component.setMaxLength(textEntry.maxLength);
                    }

                    label.setTextInputComponent(component);
                    break;
                }
                case "string_select": {
                    const selectEntry = entry as StringSelectMenuFormEntry;
                    const component = new StringSelectMenuBuilder()
                        .setCustomId(selectEntry.customId)
                        .setRequired(selectEntry.required ?? true);

                    if (selectEntry.placeholder) {
                        component.setPlaceholder(selectEntry.placeholder);
                    }
                    if (selectEntry.minValues !== undefined) {
                        component.setMinValues(selectEntry.minValues);
                    }
                    if (selectEntry.maxValues !== undefined) {
                        component.setMaxValues(selectEntry.maxValues);
                    }

                    component.addOptions(
                        selectEntry.options.map((opt) => {
                            const option = new StringSelectMenuOptionBuilder()
                                .setLabel(opt.label)
                                .setValue(opt.value)
                                .setDefault(opt.default ?? false);

                            if (opt.description) {
                                option.setDescription(opt.description);
                            }
                            if (opt.emoji) {
                                option.setEmoji(opt.emoji);
                            }

                            return option;
                        }),
                    );

                    label.setStringSelectMenuComponent(component);
                    break;
                }
                case "file_upload": {
                    const fileEntry = entry as FileUploadFormEntry;
                    const component = new FileUploadBuilder()
                        .setCustomId(fileEntry.customId)
                        .setRequired(fileEntry.required ?? true);

                    if (fileEntry.minValues !== undefined) {
                        component.setMinValues(fileEntry.minValues);
                    }
                    if (fileEntry.maxValues !== undefined) {
                        component.setMaxValues(fileEntry.maxValues);
                    }

                    label.setFileUploadComponent(component);
                    break;
                }
            }

            modal.addComponents(label);
        }

        await interaction.showModal(modal);
        this.emit(FormManagerEvents.formOpen, user);
    }

    async #handleFormSubmit(interaction: ModalSubmitInteraction) {
        const user = interaction.user;
        if (interaction.customId !== `form-${user.id}`) return;

        await interaction.deferReply();

        const formEntriesWithAnswers = this.#options.formEntries.map<FormEntry>(
            (entry: FormEntry) => {
                let rawValue: string | string[] | undefined;
                let parsedValue: unknown;

                switch (entry.componentType) {
                    case "text_input": {
                        rawValue = interaction.fields.getTextInputValue(
                            entry.customId,
                        );
                        parsedValue = entry.parser(rawValue);
                        break;
                    }
                    case "string_select": {
                        const values = interaction.fields.getStringSelectValues(
                            entry.customId,
                        );
                        rawValue = Array.from(values);
                        parsedValue = entry.parser(rawValue);
                        break;
                    }
                    case "file_upload": {
                        const files = interaction.fields.getUploadedFiles(
                            entry.customId,
                        );
                        rawValue = files?.map((f) => f.url) ?? [];
                        parsedValue = entry.parser(rawValue);
                        break;
                    }
                }

                return {
                    ...entry,
                    answer: parsedValue,
                    raw: rawValue,
                } as FormEntry;
            },
        );

        const message: MessageEditOptions =
            typeof this.#options.formResponseWhenSubmitted === "string"
                ? {
                      content: this.#options.formResponseWhenSubmitted,
                      components: [],
                  }
                : {
                      ...this.#options.formResponseWhenSubmitted,
                      components: [],
                  };
        if (this.#options.canRetakeForm) {
            message.components = undefined;
        }

        await interaction.deleteReply();
        await interaction.message?.edit(message);

        this.emit(FormManagerEvents.formSubmit, formEntriesWithAnswers, user);
    }
}

/**
 * Emitted when the form button is sent.
 * @event FormManager#sendFormButton
 * @param {User} user
 * @example
 * manager.on(FormManagerEvents.sendFormButton, (user) => console.log(`Form sent to ${user.username}!`));
 */

/**
 * Emitted when the form button is clicked.
 * @event FormManager#formOpen
 * @param {User} user
 * @example
 * manager.on(FormManagerEvents.formOpen, (user) => console.log(`Form opened by ${user.username}!`));
 */

/**
 * Emitted when the form answers are submitted.
 * @event FormManager#formSubmit
 * @param {FormEntry[]} formEntriesWithAnswers
 * @param {User} user
 * @example
 * manager.on(FormManagerEvents.sendFormButton, (entries, user) => console.log(`Form answers submitted by ${user.username}!`, entries));
 */
