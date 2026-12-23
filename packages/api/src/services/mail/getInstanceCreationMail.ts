type InstanceCreationMail = {
    name: string;
    instanceUrl: string;
    username: string;
    password: string;
};

export const getInstanceCreationMail = ({
    name,
    instanceUrl,
    username,
    password,
}: InstanceCreationMail) => ({
    subject: `Votre instance Lodex « ${name} » est prête`,
    text: [
        'Bonjour,',
        '',
        `Votre instance Lodex « ${name} » vient d’être créée.`,
        '',
        `Adresse de l’instance : ${instanceUrl}`,
        `Administration : ${instanceUrl}/admin`,
        '',
        `Identifiant : ${username}`,
        `Mot de passe : ${password}`,
    ].join('\n'),
});
