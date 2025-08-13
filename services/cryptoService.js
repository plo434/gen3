const crypto = require('crypto');
const QuantumKeyExchange = require('../crypto/key-exchange');
const HybridCryptoBridge = require('../hybrid_bridge');

class CryptoService {
    constructor() {
        this.keyExchange = new QuantumKeyExchange();
        this.cryptoBridge = new HybridCryptoBridge();
        this.activeExchanges = new Map(); // Store active key exchanges
    }

    /**
     * Initiate key exchange between two users (server-mediated)
     * @param {string} initiatorId - User initiating the exchange
     * @param {string} recipientId - User receiving the exchange
     * @param {Object} initiatorKeys - Initiator's public key
     * @param {Object} recipientKeys - Recipient's public key
     * @returns {Object} Exchange data
     */
    async initiateKeyExchange(initiatorId, recipientId, initiatorKeys, recipientKeys) {
        try {
            console.log(`Initiating key exchange between ${initiatorId} and ${recipientId}`);

            // Create key exchange through server
            const exchangeData = await this.keyExchange.initiateKeyExchange(
                initiatorId,
                recipientId,
                initiatorKeys,
                recipientKeys
            );

            // Store exchange data
            this.activeExchanges.set(exchangeData.exchangeId, exchangeData);

            console.log(`Key exchange initiated: ${exchangeData.exchangeId}`);
            return exchangeData;
        } catch (error) {
            console.error('Error initiating key exchange:', error);
            throw error;
        }
    }

    /**
     * Complete key exchange for a user
     * @param {string} exchangeId - Exchange identifier
     * @param {string} userId - User completing the exchange
     * @returns {Object} Updated exchange data
     */
    async completeKeyExchange(exchangeId, userId) {
        try {
            const exchangeData = this.activeExchanges.get(exchangeId);
            if (!exchangeData) {
                throw new Error('Exchange not found');
            }

            const updatedExchange = await this.keyExchange.completeKeyExchange(
                exchangeId,
                userId,
                exchangeData
            );

            // Update stored exchange
            this.activeExchanges.set(exchangeId, updatedExchange);

            console.log(`Key exchange completed for user ${userId}: ${exchangeId}`);
            return updatedExchange;
        } catch (error) {
            console.error('Error completing key exchange:', error);
            throw error;
        }
    }

    /**
     * Get session key for a user in a specific conversation
     * @param {string} exchangeId - Exchange identifier
     * @param {string} userId - User requesting session key
     * @returns {Object} Session key data
     */
    async getSessionKey(exchangeId, userId) {
        try {
            const exchangeData = this.activeExchanges.get(exchangeId);
            if (!exchangeData) {
                throw new Error('Exchange not found');
            }

            const sessionKeyData = await this.keyExchange.getSessionKeyForUser(
                exchangeData,
                userId
            );

            console.log(`Session key retrieved for user ${userId}: ${exchangeId}`);
            return sessionKeyData;
        } catch (error) {
            console.error('Error getting session key:', error);
            throw error;
        }
    }

    /**
     * Get active exchanges for a user
     * @param {string} userId - User ID
     * @returns {Array} List of active exchanges
     */
    async getUserActiveExchanges(userId) {
        try {
            const userExchanges = [];

            for (const [exchangeId, exchangeData] of this.activeExchanges) {
                if (exchangeData.participants.includes(userId) &&
                    exchangeData.status === 'active') {
                    userExchanges.push({
                        exchangeId,
                        participants: exchangeData.participants,
                        timestamp: exchangeData.timestamp,
                        expiresAt: exchangeData.expiresAt
                    });
                }
            }

            return userExchanges;
        } catch (error) {
            console.error('Error getting user exchanges:', error);
            throw error;
        }
    }

    /**
     * Clean up expired exchanges
     */
    async cleanupExpiredExchanges() {
        try {
            const now = new Date();
            const expiredExchanges = [];

            for (const [exchangeId, exchangeData] of this.activeExchanges) {
                if (new Date(exchangeData.expiresAt) < now) {
                    expiredExchanges.push(exchangeId);
                }
            }

            // Remove expired exchanges
            expiredExchanges.forEach(exchangeId => {
                this.activeExchanges.delete(exchangeId);
                console.log(`Removed expired exchange: ${exchangeId}`);
            });

            return expiredExchanges.length;
        } catch (error) {
            console.error('Error cleaning up expired exchanges:', error);
            throw error;
        }
    }

    /**
     * Generate new key pair for a user
     * @param {string} userId - User ID
     * @returns {Object} Generated key pair
     */
    async generateUserKeyPair(userId) {
        try {
            console.log(`Generating key pair for user: ${userId}`);
            const keyPair = await this.keyExchange.generateKeyPair(userId);

            console.log(`Key pair generated successfully for user: ${userId}`);
            return keyPair;
        } catch (error) {
            console.error('Error generating user key pair:', error);
            throw error;
        }
    }

    /**
     * Verify key validity
     * @param {Object} keyMetadata - Key metadata
     * @returns {boolean} True if key is valid
     */
    async verifyKeyValidity(keyMetadata) {
        try {
            return this.keyExchange.verifyKeyValidity(keyMetadata);
        } catch (error) {
            console.error('Error verifying key validity:', error);
            return false;
        }
    }

    /**
     * Sign data with private key (for client-side use)
     * @param {string} data - Data to sign
     * @param {string} privateKey - Private key
     * @returns {Object} Signature data
     */
    async signData(data, privateKey) {
        try {
            return this.keyExchange.signData(data, privateKey);
        } catch (error) {
            console.error('Error signing data:', error);
            throw error;
        }
    }

    /**
     * Verify signature with public key
     * @param {string} data - Original data
     * @param {string} signature - Signature to verify
     * @param {string} publicKey - Public key
     * @returns {boolean} True if signature is valid
     */
    async verifySignature(data, signature, publicKey) {
        try {
            return this.keyExchange.verifySignature(data, signature, publicKey);
        } catch (error) {
            console.error('Error verifying signature:', error);
            throw error;
        }
    }

    /**
     * Get system information
     * @returns {Object} System information
     */
    getSystemInfo() {
        return {
            ...this.keyExchange.getSystemInfo(),
            activeExchanges: this.activeExchanges.size,
            service: 'End-to-End Crypto Service',
            features: [
                'Server-mediated key exchange',
                'Client-side encryption/decryption',
                'Session key management',
                'RSA-4096 asymmetric encryption',
                'AES-256-GCM symmetric encryption'
            ]
        };
    }

    /**
     * Get exchange statistics
     * @returns {Object} Exchange statistics
     */
    getExchangeStats() {
        const totalExchanges = this.activeExchanges.size;
        let pendingExchanges = 0;
        let activeExchanges = 0;
        let expiredExchanges = 0;

        for (const exchangeData of this.activeExchanges.values()) {
            if (exchangeData.status === 'pending') {
                pendingExchanges++;
            } else if (exchangeData.status === 'active') {
                activeExchanges++;
            }
        }

        return {
            total: totalExchanges,
            pending: pendingExchanges,
            active: activeExchanges,
            expired: expiredExchanges
        };
    }
}

module.exports = new CryptoService();
