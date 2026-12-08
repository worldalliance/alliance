export const welcomeMessage = `Welcome to the Alliance! You'll receive a text here when you have a new task to complete. Text STOP to opt out.`;

export const suspensionMessage = `You missed an assigned non-optional task in each of the last 3 weeks you had tasks, so we've suspended your Alliance agreement automatically. `;

export const reinstatementMessage = "Your agreement has been reinstated.";

export const reinstatementTextMessage = (link: string) =>
  `${reinstatementMessage} Task assignment resumes with the next action. ${link}`;
