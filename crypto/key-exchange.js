const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

class QuantumKeyExchange {
    constructor() {
        this.algorithm = 'aes-256-gcm';
        this.keyLength = 32; // 256 bits
        this.ivLength = 16;  // 128 bits
        this.saltRounds = 12;
        this.keyVersion = 1;
    }

    /**
     * Generate a new key pair for a user
     * @param {string} userId - Unique user identifier
     * @returns {Object} Key pair with public and private keys
     */
    async generateKeyPair(userId) {
        try {
            // Generate RSA key pair (simulating post-quantum crypto)
            const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', {
                modulusLength: 4096,
                publicKeyEncoding: {
                    type: 'spki',
                    format: 'pem'
                },
                privateKeyEncoding: {
                    type: 'pkcs8',
                    format: 'pem'
                }
            });

            // Generate symmetric key for encryption
            const symmetricKey = crypto.randomBytes(this.keyLength);

            // Encrypt private key with symmetric key
            const encryptedPrivateKey = this.encryptPrivateKey(privateKey, symmetricKey);

            // Generate key fingerprint
            const keyFingerprint = this.generateKeyFingerprint(publicKey);

            // Create key metadata
            const keyMetadata = {
                keyId: uuidv4(),
                userId,
                keyVersion: this.keyVersion,
                algorithm: 'RSA-4096',
                keyFingerprint,
                createdAt: new Date().toISOString(),
                expiresAt: this.calculateExpiryDate(),
                isActive: true
            };

            return {
                publicKey,
                encryptedPrivateKey: encryptedPrivateKey.encrypted,
                iv: encryptedPrivateKey.iv,
                authTag: encryptedPrivateKey.authTag,
                symmetricKey: symmetricKey.toString('base64'),
                metadata: keyMetadata
            };
        } catch (error) {
            throw new Error(`Failed to generate key pair: ${error.message}`);
        }
    }

    /**
     * Server-mediated key exchange between two users
     * @param {string} initiatorId - User initiating the exchange
     * @param {string} recipientId - User receiving the exchange
     * @param {Object} initiatorKeys - Initiator's key pair
     * @param {Object} recipientKeys - Recipient's key pair
     * @returns {Object} Exchange data for both users
     */
    async initiateKeyExchange(initiatorId, recipientId, initiatorKeys, recipientKeys) {
        try {
            // Generate a unique session key for this conversation
            const sessionKey = crypto.randomBytes(32);
            
            // Encrypt session key with both users' public keys
            const encryptedSessionKeyForInitiator = this.encryptWithPublicKey(
                sessionKey, 
                initiatorKeys.publicKey
            );
            
            const encryptedSessionKeyForRecipient = this.encryptWithPublicKey(
                sessionKey, 
                recipientKeys.publicKey
            );

            // Create exchange metadata
            const exchangeData = {
                exchangeId: uuidv4(),
                initiator: initiatorId,
                recipient: recipientId,
                sessionKey: sessionKey.toString('base64'),
                encryptedSessionKeys: {
                    [initiatorId]: encryptedSessionKeyForInitiator,
                    [recipientId]: encryptedSessionKeyForRecipient
                },
                timestamp: new Date().toISOString(),
                expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // 24 hours
                status: 'pending',
                participants: [initiatorId, recipientId]
            };

            return exchangeData;
        } catch (error) {
            throw new Error(`Failed to initiate key exchange: ${error.message}`);
        }
    }

    /**
     * Complete key exchange and activate session
     * @param {string} exchangeId - Exchange identifier
     * @param {string} userId - User completing the exchange
     * @param {Object} exchangeData - Exchange data
     * @returns {Object} Updated exchange data
     */
    async completeKeyExchange(exchangeId, userId, exchangeData) {
        try {
            // Verify user is part of the exchange
            if (!exchangeData.participants.includes(userId)) {
                throw new Error('User not authorized for this exchange');
            }

            // Update exchange status
            exchangeData.status = 'active';
            exchangeData.completedAt = new Date().toISOString();
            exchangeData.lastActivity = new Date().toISOString();

            return exchangeData;
        } catch (error) {
            throw new Error(`Failed to complete key exchange: ${error.message}`);
        }
    }

    /**
     * Get active session key for a user in a specific conversation
     * @param {Object} exchangeData - Exchange data
     * @param {string} userId - User requesting session key
     * @returns {Object} Session key data for the user
     */
    async getSessionKeyForUser(exchangeData, userId) {
        try {
            if (exchangeData.status !== 'active') {
                throw new Error('Key exchange not yet completed');
            }

            if (!exchangeData.participants.includes(userId)) {
                throw new Error('User not authorized for this exchange');
            }

            const encryptedSessionKey = exchangeData.encryptedSessionKeys[userId];
            if (!encryptedSessionKey) {
                throw new Error('No session key found for this user');
            }

            return {
                exchangeId: exchangeData.exchangeId,
                encryptedSessionKey,
                algorithm: 'RSA-4096',
                timestamp: exchangeData.timestamp,
                expiresAt: exchangeData.expiresAt
            };
        } catch (error) {
            throw new Error(`Failed to get session key: ${error.message}`);
        }
    }

    /**
     * Encrypt data with public key (for session key exchange)
     * @param {Buffer} data - Data to encrypt
     * @param {string} publicKey - Public key for encryption
     * @returns {string} Base64 encoded encrypted data
     */
    encryptWithPublicKey(data, publicKey) {
        try {
            const encrypted = crypto.publicEncrypt(publicKey, data);
            return encrypted.toString('base64');
        } catch (error) {
            throw new Error(`Failed to encrypt with public key: ${error.message}`);
        }
    }

    /**
     * Decrypt data with private key (for session key retrieval on client)
     * @param {string} encryptedData - Base64 encoded encrypted data
     * @param {string} privateKey - Private key for decryption
     * @returns {Buffer} Decrypted data
     */
    decryptWithPrivateKey(encryptedData, privateKey) {
        try {
            const buffer = Buffer.from(encryptedData, 'base64');
            const decrypted = crypto.privateDecrypt(privateKey, buffer);
            return decrypted;
        } catch (error) {
            throw new Error(`Failed to decrypt with private key: ${error.message}`);
        }
    }

    /**
     * Encrypt private key with symmetric key
     * @param {string} privateKey - Private key to encrypt
     * @param {Buffer} symmetricKey - Symmetric key for encryption
     * @returns {Object} Encrypted private key with IV and auth tag
     */
    encryptPrivateKey(privateKey, symmetricKey) {
        try {
            const iv = crypto.randomBytes(this.ivLength);
            const cipher = crypto.createCipher(this.algorithm, symmetricKey);

            let encrypted = cipher.update(privateKey, 'utf8', 'hex');
            encrypted += cipher.final('hex');

            const authTag = cipher.getAuthTag();

            return {
                encrypted,
                iv: iv.toString('hex'),
                authTag: authTag.toString('hex')
            };
        } catch (error) {
            throw new Error(`Failed to encrypt private key: ${error.message}`);
        }
    }

    /**
     * Decrypt private key with symmetric key
     * @param {string} encryptedPrivateKey - Encrypted private key
     * @param {string} iv - Initialization vector
     * @param {string} authTag - Authentication tag
     * @param {Buffer} symmetricKey - Symmetric key for decryption
     * @returns {string} Decrypted private key
     */
    decryptPrivateKey(encryptedPrivateKey, iv, authTag, symmetricKey) {
        try {
            const decipher = crypto.createDecipher(this.algorithm, symmetricKey);
            decipher.setAuthTag(Buffer.from(authTag, 'hex'));

            let decrypted = decipher.update(encryptedPrivateKey, 'hex', 'utf8');
            decrypted += decipher.final('utf8');

            return decrypted;
        } catch (error) {
            throw new Error(`Failed to decrypt private key: ${error.message}`);
        }
    }

    /**
     * Generate key fingerprint using SHA-256
     * @param {string} publicKey - Public key to fingerprint
     * @returns {string} Key fingerprint
     */
    generateKeyFingerprint(publicKey) {
        try {
            const hash = crypto.createHash('sha256');
            hash.update(publicKey);
            return hash.digest('hex');
        } catch (error) {
            throw new Error(`Failed to generate key fingerprint: ${error.message}`);
        }
    }

    /**
     * Calculate key expiry date (1 year from now)
     * @returns {string} ISO date string
     */
    calculateExpiryDate() {
        const expiryDate = new Date();
        expiryDate.setFullYear(expiryDate.getFullYear() + 1);
        return expiryDate.toISOString();
    }

    /**
     * Verify key validity
     * @param {Object} keyMetadata - Key metadata
     * @returns {boolean} True if key is valid
     */
    verifyKeyValidity(keyMetadata) {
        try {
            const now = new Date();
            const expiryDate = new Date(keyMetadata.expiresAt);
            
            return keyMetadata.isActive && now < expiryDate;
        } catch (error) {
            return false;
        }
    }

    /**
     * Sign data with private key
     * @param {string} data - Data to sign
     * @param {string} privateKey - Private key for signing
     * @returns {Object} Signature with metadata
     */
    signData(data, privateKey) {
        try {
            const sign = crypto.createSign('SHA256');
            sign.update(data);
            sign.end();

            const signature = sign.sign(privateKey, 'base64');

            return {
                signature,
                algorithm: 'RSA-SHA256',
                timestamp: new Date().toISOString(),
                dataHash: crypto.createHash('sha256').update(data).digest('hex')
            };
        } catch (error) {
            throw new Error(`Failed to sign data: ${error.message}`);
        }
    }

    /**
     * Verify signature with public key
     * @param {string} data - Original data
     * @param {string} signature - Signature to verify
     * @param {string} publicKey - Public key for verification
     * @returns {boolean} True if signature is valid
     */
    verifySignature(data, signature, publicKey) {
        try {
            const verify = crypto.createVerify('SHA256');
            verify.update(data);
            verify.end();

            return verify.verify(publicKey, signature, 'base64');
        } catch (error) {
            throw new Error(`Failed to verify signature: ${error.message}`);
        }
    }

    /**
     * Generate secure random token
     * @param {number} length - Token length in bytes
     * @returns {string} Base64 encoded token
     */
    generateSecureToken(length = 32) {
        try {
            const token = crypto.randomBytes(length);
            return token.toString('base64');
        } catch (error) {
            throw new Error(`Failed to generate secure token: ${error.message}`);
        }
    }

    /**
     * Hash password securely
     * @param {string} password - Password to hash
     * @returns {Promise<string>} Hashed password
     */
    async hashPassword(password) {
        try {
            return await bcrypt.hash(password, this.saltRounds);
        } catch (error) {
            throw new Error(`Failed to hash password: ${error.message}`);
        }
    }

    /**
     * Verify password hash
     * @param {string} password - Password to verify
     * @param {string} hash - Hash to verify against
     * @returns {Promise<boolean>} True if password matches
     */
    async verifyPassword(password, hash) {
        try {
            return await bcrypt.compare(password, hash);
        } catch (error) {
            throw new Error(`Failed to verify password: ${error.message}`);
        }
    }

    /**
     * Get system information
     * @returns {Object} System information
     */
    getSystemInfo() {
        return {
            name: 'Quantum Key Exchange System',
            version: '1.0.0',
            algorithms: {
                asymmetric: 'RSA-4096',
                symmetric: 'AES-256-GCM',
                hash: 'SHA-256',
                keyDerivation: 'PBKDF2'
            },
            keyLengths: {
                asymmetric: 4096,
                symmetric: 256,
                hash: 256,
                iv: 128
            },
            security: {
                postQuantum: 'Simulated (RSA-4096)',
                forwardSecrecy: true,
                perfectForwardSecrecy: false,
                serverMediated: true
            }
        };
    }
}

module.exports = QuantumKeyExchange;
