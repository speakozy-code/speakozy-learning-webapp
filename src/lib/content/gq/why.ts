/** Hand-written Arabic explanations for questions where the generic rule is not enough. Key = exact question prompt. One language per line. */
export const CUSTOM_WHY: Record<string, string> = {
  'Who ___ at the party? (Who was there?)':
    'بنسأل عن الشخص اللي كان موجود، يعني كلمة السؤال هي نفسها الفاعل.\nعلشان كده مفيش مساعد:\nWho was at the party?\nلو فيه شخص تاني في الجملة، الشكل بيتغيّر:\nWho did you meet?',
  'Who ___ you meet at the party?':
    'إنت اللي قابلت، وبنسأل عن الشخص اللي قابلته.\nعلشان كده محتاجين مساعد الماضي، والفعل بيرجع لأصله:\nWho did you meet?',
};
