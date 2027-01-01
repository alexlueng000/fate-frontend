// Only a click in this tab can initiate a send. Reloads and sign-ins restore text for review.
let pending: { owner: number; text: string; expires: number } | undefined;

export function stageHomeQuestion(owner: number, text: string) {
  pending = { owner, text, expires: Date.now() + 60000 };
}

export function consumeHomeQuestion(owner: number, text: string) {
  const question = pending;
  pending = undefined;
  return (
    !!question &&
    question.owner === owner &&
    question.text === text &&
    question.expires > Date.now()
  );
}
