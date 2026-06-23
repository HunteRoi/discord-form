import {
    AttachmentBuilder,
    Client,
    FileBuilder,
    IntentsBitField,
    MessageFlags,
    Partials,
    TextDisplayBuilder,
    TextInputStyle,
    type User,
} from "discord.js";

import {
    type FormEntry,
    FormManager,
    FormManagerEvents,
} from "../lib/index.js";

const client = new Client({
    intents: [
        IntentsBitField.Flags.DirectMessages,
        IntentsBitField.Flags.GuildMessages,
        IntentsBitField.Flags.MessageContent,
    ],
    partials: [Partials.Channel, Partials.Message],
});

const surveyOriginChannelByUserId = new Map<string, string>();

/**
 * Example form entries showcasing all available component types
 */
const formEntries: FormEntry[] = [
    // Text Input Component - Short text
    // {
    //     componentType: "text_input",
    //     customId: "username",
    //     label: "What's your username?",
    //     description: "Your unique Discord username",
    //     responseType: "string",
    //     parser: (value) => value.toString().trim(),
    //     style: TextInputStyle.Short,
    //     maxLength: 32,
    //     minLength: 3,
    //     placeholder: "Enter your username",
    //     required: true,
    // },
    // Text Input Component - Paragraph text
    // {
    //     componentType: "text_input",
    //     customId: "bio",
    //     label: "Tell us about yourself",
    //     description: "A short bio (max 200 characters)",
    //     responseType: "string",
    //     parser: (value) => value.toString().trim(),
    //     style: TextInputStyle.Paragraph,
    //     maxLength: 200,
    //     minLength: 10,
    //     placeholder: "Share your interests, hobbies, etc.",
    //     required: false,
    // },
    // Text Input Component - Number
    {
        componentType: "text_input",
        customId: "age",
        label: "How old are you?",
        description: "Your age (numeric only)",
        responseType: "number",
        parser: (value) => Number(value),
        style: TextInputStyle.Short,
        maxLength: 3,
        minLength: 1,
        placeholder: "18",
        required: true,
    },
    // String Select Menu Component - Single selection
    {
        componentType: "string_select",
        customId: "level",
        label: "What's your experience level?",
        description: "Choose the option that best describes you",
        responseType: "string",
        parser: (value) => (Array.isArray(value) ? value[0] : value),
        placeholder: "Select an option",
        minValues: 1,
        maxValues: 1,
        required: true,
        options: [
            {
                label: "Beginner",
                value: "beginner",
                description: "Just starting out",
                emoji: "🌱",
                default: false,
            },
            {
                label: "Intermediate",
                value: "intermediate",
                description: "Some experience",
                emoji: "📚",
                default: false,
            },
            {
                label: "Advanced",
                value: "advanced",
                description: "Lots of experience",
                emoji: "🚀",
                default: false,
            },
        ],
    },
    // String Select Menu Component - Multi-selection
    {
        componentType: "string_select",
        customId: "interests",
        label: "What are your interests?",
        description: "Select all that apply (2-5 options)",
        responseType: "string_array",
        parser: (values) => (Array.isArray(values) ? values : [values]),
        placeholder: "Select your interests",
        minValues: 2,
        maxValues: 5,
        required: true,
        options: [
            {
                label: "Gaming",
                value: "gaming",
                emoji: "🎮",
            },
            {
                label: "Music",
                value: "music",
                emoji: "🎵",
            },
            {
                label: "Art",
                value: "art",
                emoji: "🎨",
            },
            {
                label: "Programming",
                value: "programming",
                emoji: "💻",
            },
            {
                label: "Sports",
                value: "sports",
                emoji: "⚽",
            },
        ],
    },
    // File Upload Component - Single file
    {
        componentType: "file_upload",
        customId: "avatar",
        label: "Upload your profile picture",
        description: "Choose an image file (JPG, PNG)",
        responseType: "file_url",
        parser: (urls) => (Array.isArray(urls) ? urls[0] : urls),
        minValues: 1,
        maxValues: 1,
        required: false,
    },
    // File Upload Component - Multiple files
    {
        componentType: "file_upload",
        customId: "portfolio",
        label: "Upload your portfolio files",
        description: "Upload up to 3 files showcasing your work",
        responseType: "file_urls",
        parser: (urls) => (Array.isArray(urls) ? urls : [urls]),
        minValues: 0,
        maxValues: 3,
        required: false,
    },
] as FormEntry[];

const manager = new FormManager(client, {
    buttonLabel: "START SURVEY",
    formTitle: "User Survey",
    formResponseWhenSubmitted:
        "Thank you for completing the survey! Your responses have been recorded.",
    introductionMessage: {
        content:
            "**Welcome to our Community Survey!**\n\nWe'd love to learn more about you. This survey will take about 5 minutes to complete.",
        embeds: [],
    },
    formEntries: formEntries as any, // only the first five entries will be used due to Discord's modal component limit
    canRetakeForm: true,
});

client.once("clientReady", () => console.log("✅ Bot connected and ready!"));

client.on("messageCreate", async (message) => {
    console.log(
        `📩 Message received from ${message.author.username}: ${message.content}`,
    );
    if (message.author.bot) return;

    // Send form to the user if they send a specific message
    if (message.content.toLowerCase() === "!survey") {
        if (message.guildId) {
            surveyOriginChannelByUserId.set(
                message.author.id,
                message.channelId,
            );
        }
        await manager.sendFormButtonTo(message.author);
    }
});

manager.on(FormManagerEvents.sendFormButton, (user) =>
    console.log(`📨 Form sent to ${user.username}`),
);

manager.on(FormManagerEvents.formOpen, (user) =>
    console.log(`📂 Form opened by ${user.username}`),
);

manager.on(
    FormManagerEvents.formSubmit,
    async (entries: FormEntry[], user: User) => {
        console.log(`✅ Survey completed by ${user.username}`);
        console.log("Responses:", entries);

        // Example: Access specific responses
        // const usernameEntry = entries.find((e) => e.customId === "username");
        const levelEntry = entries.find((e) => e.customId === "level");
        const interestsEntry = entries.find((e) => e.customId === "interests");
        const avatarEntry = entries.find((e) => e.customId === "avatar");

        // console.log("  Username:", usernameEntry?.answer);
        console.log("  Level:", levelEntry?.answer);
        console.log("  Interests:", interestsEntry?.answer);
        console.log("  Avatar URL:", avatarEntry?.answer);

        const originChannelId = surveyOriginChannelByUserId.get(user.id);
        if (!originChannelId) {
            return;
        }

        const channel = await client.channels
            .fetch(originChannelId)
            .catch(() => null);
        if (!channel?.isTextBased() || !channel.isSendable()) {
            return;
        }

        const fileUrls = entries.flatMap((entry) => {
            if (entry.componentType !== "file_upload") return [];
            if (Array.isArray(entry.raw)) return entry.raw;
            return entry.raw ? [entry.raw] : [];
        });

        const lines = entries.map((entry) => {
            if (entry.componentType === "file_upload") {
                const urls = Array.isArray(entry.raw)
                    ? entry.raw
                    : entry.raw
                      ? [entry.raw]
                      : [];

                const display =
                    urls.length === 0
                        ? "(no file)"
                        : urls.map((url) => `<${url}>`).join(" ");

                return `• ${entry.label}: ${display}`;
            }

            const value =
                entry.answer === undefined
                    ? "(no answer)"
                    : Array.isArray(entry.answer)
                      ? entry.answer.join(", ")
                      : String(entry.answer);
            return `• ${entry.label}: ${value}`;
        });

        if (fileUrls.length > 0) {
            const files = fileUrls.map((url, index) => {
                const safeUrl = new URL(url);
                const pathname = safeUrl.pathname;
                const extensionMatch = /\.[a-zA-Z0-9]+$/.exec(pathname);
                const extension = extensionMatch?.[0] ?? "";
                const name = `submission-file-${index + 1}${extension}`;
                return new AttachmentBuilder(url).setName(name);
            });

            const fileComponents = files.map((file) =>
                new FileBuilder().setURL(`attachment://${file.name}`),
            );

            const textBlock = new TextDisplayBuilder().setContent(
                [`📝 Survey submission from <@${user.id}>`, ...lines].join(
                    "\n",
                ),
            );

            await channel.send({
                flags: MessageFlags.IsComponentsV2,
                files,
                components: [textBlock, ...fileComponents],
            });
        } else {
            await channel.send({
                content: [
                    `📝 Survey submission from <@${user.id}>`,
                    ...lines,
                ].join("\n"),
            });
        }

        surveyOriginChannelByUserId.delete(user.id);
    },
);

client.login(process.env.DISCORD_TOKEN || "TOKEN");
