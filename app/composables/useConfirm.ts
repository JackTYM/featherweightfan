interface Question { title: string; detail?: string; action: string }

const question = shallowRef<(Question & { answer: (yes: boolean) => void }) | null>(null);

/** Asks before something is lost, in our own dialog: some browsers and in-app browsers suppress window.confirm(), which then answers "no". */
export function useConfirm() {
  return {
    question,
    ask: (q: Question) => new Promise<boolean>((resolve) => {
      question.value = { ...q, answer: (yes) => { question.value = null; resolve(yes); } };
    }),
  };
}
