import textToSpeech from '@google-cloud/text-to-speech';
import * as protos from "@google-cloud/text-to-speech/build/protos/protos"

// Import other required libraries
import fs from 'fs';
import util from 'util';

// Creates a client
const client = new textToSpeech.TextToSpeechClient();
export default async function synthesizeSpeech(text="hello, world!", output: String | null=null): Promise<Uint8Array | string | undefined> {
    // The text to synthesize 

    // Construct the request
    const request: protos.google.cloud.texttospeech.v1.ISynthesizeSpeechRequest = {
        input: { text },
        voice: { languageCode: 'en-US', ssmlGender: "NEUTRAL" },
        // select the type of audio encoding
        audioConfig: { audioEncoding: "MP3" },
    };

    // Performs the text-to-speech request
    const [response] = await client.synthesizeSpeech(request);
    // Write the binary audio content to a local file
    const writeFile = util.promisify(fs.writeFile);

    if (!response.audioContent) {
        console.log('No audio content found');
        return
    }   
    if (output){
        await writeFile(output.toString(), response.audioContent, 'binary');
        console.log('Audio content written to file: ' + output.toString());
    }
    return response.audioContent
}
