# Mood Gauge: Private Community Sentiment Analysis

Mood Gauge leverages **Zama's Fully Homomorphic Encryption (FHE) technology** to provide insightful sentiment analysis on encrypted messages from platforms like Discord and Telegram. By utilizing advanced FHE techniques, our tool empowers decentralized autonomous organizations (DAOs) with valuable sentiment metrics, enhancing governance and community engagement through privacy-preserving analytics.

## Understanding the Challenge

In the era of digital communication, understanding community sentiment is crucial for effective governance, especially in decentralized environments like DAOs. However, analyzing sentiment from encrypted messages while maintaining user privacy presents a significant challenge. Traditional methods often compromise either confidentiality or the comprehensiveness of sentiment analysis, leading to misinterpretations and inefficient governance decisions.

## The FHE Solution

Mood Gauge employs **Zama's open-source FHE libraries** to perform robust sentiment analysis on encrypted Discord or Telegram messages. With FHE, we can process encrypted data directly, revealing sentiment trends without decrypting the data, thereby preserving user privacy. This allows us to deliver insights that reflect true community sentiment without exposing individual communications, empowering DAOs to make informed decisions.

## Core Functionalities

- **Encrypted Text Sentiment Analysis:** Analyze the sentiment of encrypted messages, providing insights into community opinions while ensuring privacy.
- **FHE Heatmap Generation:** Create dynamic heatmaps showcasing the overall sentiment trends within a community, facilitating effective governance.
- **Anonymous Keyword Aggregation:** Aggregate keywords from messages anonymously, allowing decision-makers to identify topics of interest or concern without compromising user identities.
- **Opinion Manipulation Prevention:** Implement mechanisms to detect and prevent artificial sentiment manipulation, maintaining the integrity of the analysis.

## Technology Stack

- **Zama FHE SDK (Concrete / TFHE-rs):** The primary library for confidential computing and FHE implementation.
- **Node.js:** Server-side JavaScript runtime for building the application.
- **Hardhat:** Development environment for Ethereum smart contract development.
- **Solidity:** Programming language for writing smart contracts.

## Directory Layout

Here's the structure of the project files:
fhe-mood-gauge/
│
├── contracts/
│   └── FHE_Mood_Gauge.sol
├── scripts/
│   └── deploy.js
├── src/
│   ├── index.js
│   └── sentimentAnalysis.js
├── test/
│   └── FHE_Mood_Gauge.test.js
├── .env.example
├── package.json
└── README.md

## Installation Instructions

To set up the Mood Gauge project, follow these steps:

1. Ensure you have **Node.js** (v14 or higher) installed on your machine.
2. Install Hardhat globally by running the command:bash
   npm install --global hardhat
3. After downloading the project files, navigate to the project directory:bash
   cd fhe-mood-gauge
4. Install the necessary dependencies, including Zama's FHE libraries, by executing:bash
   npm install
5. Set up your environment variables by copying the `.env.example` to `.env` and filling out the required fields.

## Building and Running the Application

To compile the smart contracts, test the project, and run the application, use the following commands:

1. **Compile the smart contracts:**bash
   npx hardhat compile
2. **Run tests to ensure everything works as intended:**bash
   npx hardhat test
3. **Deploy the smart contracts:**bash
   npx hardhat run scripts/deploy.js --network <network_name>
   Replace `<network_name>` with your chosen Ethereum network, for example, `mainnet` or `rinkeby`.

4. **Start the application:**bash
   node src/index.js

## Example Usage

Here's how you can utilize the sentiment analysis feature in this project:javascript
const { analyzeSentiment } = require('./src/sentimentAnalysis');

async function main() {
    const encryptedMessage = "Encrypted_Text_Here"; // Replace with your actual encrypted message
    const sentiment = await analyzeSentiment(encryptedMessage);
    console.log(`The analyzed sentiment is: ${sentiment}`);
}

main();

This snippet demonstrates how to analyze an encrypted message using the `analyzeSentiment` function, revealing the community's sentiment.

## Acknowledgements

### Powered by Zama

We extend our heartfelt thanks to the Zama team for their pioneering work in the field of Fully Homomorphic Encryption. Their open-source tools and resources have made developing confidential blockchain applications like Mood Gauge possible, pushing the boundaries of privacy and data security in community governance.

---

With Mood Gauge, experience the revolutionary blend of privacy and analytical power. Engage with your community's sentiments without ever compromising confidentiality! 🌈