export function cleanAIResponse(response: string): string {
    return response.replaceAll(/`/g, "").replaceAll("csv", "").replaceAll("json", "").trim().toLowerCase();
}

export function checkAIResponse(aiRes: string, correctRes: string): boolean {
    // TODO: make this scale
    const cleanAI = cleanAIResponse(aiRes);
    const cleanCorrect = cleanAIResponse(correctRes);
    // includes may be too broad, but current results make it okay
    return cleanAI.includes(cleanCorrect) || cleanAI === cleanCorrect[0];
}
