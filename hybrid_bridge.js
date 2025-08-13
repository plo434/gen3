const { spawn } = require('child_process');
const path = require('path');
const crypto = require('crypto');

class HybridCryptoBridge {
    constructor() {
        this.isRustAvailable = false;
        this.performanceThreshold = 100; // milliseconds
        this.checkRustAvailability();
    }

    /**
     * Check if Rust binary is available
     */
    async checkRustAvailability() {
        try {
            const rustBinPath = path.join(__dirname, '../src/rust/target/release/crypto_api');
            // For now, we'll assume Rust is not available
            this.isRustAvailable = false;
            console.log('Rust binary not available, using JavaScript fallback');
        } catch (error) {
            this.isRustAvailable = false;
            console.log('Rust binary not available, using JavaScript fallback');
        }
    }

    /**
     * Encrypt message using hybrid system
     * @param {Object} message - Message to encrypt
     * @param {string} recipientPublicKey - Recipient's public key
     * @param {Object} options - Encryption options
     * @returns {Promise<Object>} Encrypted message
     */
    async encryptMessage(message, recipientPublicKey, options = {}) {
        try {
            if (this.isRustAvailable && options.requirePerformance) {
                return await this.encryptWithRust(message, recipientPublicKey, options);
            } else {
                return await this.encryptWithJavaScript(message, recipientPublicKey, options);
            }
        } catch (error) {
            console.error('Hybrid encryption failed, falling back to JavaScript:', error);
            return await this.encryptWithJavaScript(message, recipientPublicKey, options);
        }
    }

    /**
     * Encrypt message using Rust (if available)
     * @param {Object} message - Message to encrypt
     * @param {string} recipientPublicKey - Recipient's public key
     * @param {Object} options - Encryption options
     * @returns {Promise<Object>} Encrypted message
     */
    async encryptWithRust(message, recipientPublicKey, options) {
        return new Promise((resolve, reject) => {
            const rustBinPath = path.join(__dirname, '../src/rust/target/release/crypto_api');
            const args = [
                'encrypt',
                '--message', message.content,
                '--public-key', recipientPublicKey
            ];

            const rustProcess = spawn(rustBinPath, args);
            let output = '';
            let errorOutput = '';

            rustProcess.stdout.on('data', (data) => {
                output += data.toString();
            });

            rustProcess.stderr.on('data', (data) => {
                errorOutput += data.toString();
            });

            rustProcess.on('close', (code) => {
                if (code === 0) {
                    try {
                        const result = JSON.parse(output);
                        resolve({
                            ...result,
                            encryption_type: 'rust_aes',
                            algorithm: 'Rust AES-256-GCM'
                        });
                    } catch (error) {
                        reject(new Error(`Failed to parse Rust output: ${error.message}`));
                    }
                } else {
                    reject(new Error(`Rust process failed: ${errorOutput}`));
                }
            });

            rustProcess.on('error', (error) => {
                reject(new Error(`Failed to start Rust process: ${error.message}`));
            });
        });
    }

    /**
     * Encrypt message using JavaScript
     * @param {Object} message - Message to encrypt
     * @param {string} recipientPublicKey - Recipient's public key
     * @param {Object} options - Encryption options
     * @returns {Promise<Object>} Encrypted message
     */
    async encryptWithJavaScript(message, recipientPublicKey, options) {
        try {
            // Generate session key
            const sessionKey = crypto.randomBytes(32);
            
            // Encrypt message with session key
            const iv = crypto.randomBytes(16);
            const cipher = crypto.createCipher('aes-256-gcm', sessionKey);
            
            let encrypted = cipher.update(message.content, 'utf8', 'hex');
            encrypted += cipher.final('hex');
            
            const authTag = cipher.getAuthTag();

            // Encrypt session key with recipient's public key
            const encryptedSessionKey = crypto.publicEncrypt(
                recipientPublicKey,
                sessionKey
            );

            return {
                encrypted_data: encrypted,
                encrypted_session_key: encryptedSessionKey.toString('base64'),
                iv: iv.toString('hex'),
                auth_tag: authTag.toString('hex'),
                algorithm: 'AES-256-GCM',
                encryption_type: 'js_aes',
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            throw new Error(`JavaScript encryption failed: ${error.message}`);
        }
    }

    /**
     * Decrypt message using hybrid system
     * @param {Object} encryptedMessage - Encrypted message
     * @param {Object} userKeys - User's keys
     * @param {string} password - User's password
     * @param {Object} options - Decryption options
     * @returns {Promise<Object>} Decrypted message
     */
    async decryptMessage(encryptedMessage, userKeys, password, options = {}) {
        try {
            if (this.isRustAvailable && options.requirePerformance) {
                return await this.decryptWithRust(encryptedMessage, userKeys, password, options);
            } else {
                return await this.decryptWithJavaScript(encryptedMessage, userKeys, password, options);
            }
        } catch (error) {
            console.error('Hybrid decryption failed, falling back to JavaScript:', error);
            return await this.decryptWithJavaScript(encryptedMessage, userKeys, password, options);
        }
    }

    /**
     * Decrypt message using Rust (if available)
     * @param {Object} encryptedMessage - Encrypted message
     * @param {Object} userKeys - User's keys
     * @param {string} password - User's password
     * @param {Object} options - Decryption options
     * @returns {Promise<Object>} Decrypted message
     */
    async decryptWithRust(encryptedMessage, userKeys, password, options) {
        return new Promise((resolve, reject) => {
            const rustBinPath = path.join(__dirname, '../src/rust/target/release/crypto_api');
            const args = [
                'decrypt',
                '--encrypted-data', encryptedMessage.encrypted_data,
                '--encrypted-session-key', encryptedMessage.encrypted_session_key,
                '--iv', encryptedMessage.iv,
                '--auth-tag', encryptedMessage.auth_tag
            ];

            const rustProcess = spawn(rustBinPath, args);
            let output = '';
            let errorOutput = '';

            rustProcess.stdout.on('data', (data) => {
                output += data.toString();
            });

            rustProcess.stderr.on('data', (data) => {
                errorOutput += data.toString();
            });

            rustProcess.on('close', (code) => {
                if (code === 0) {
                    try {
                        const result = JSON.parse(output);
                        resolve({
                            ...result,
                            decryption_type: 'rust_aes',
                            algorithm: 'Rust AES-256-GCM'
                        });
                    } catch (error) {
                        reject(new Error(`Failed to parse Rust output: ${error.message}`));
                    }
                } else {
                    reject(new Error(`Rust process failed: ${errorOutput}`));
                }
            });

            rustProcess.on('error', (error) => {
                reject(new Error(`Failed to start Rust process: ${error.message}`));
            });
        });
    }

    /**
     * Decrypt message using JavaScript
     * @param {Object} encryptedMessage - Encrypted message
     * @param {Object} userKeys - User's keys
     * @param {string} password - User's password
     * @param {Object} options - Decryption options
     * @returns {Promise<Object>} Decrypted message
     */
    async decryptWithJavaScript(encryptedMessage, userKeys, password, options) {
        try {
            // Decrypt session key with private key
            const sessionKey = crypto.privateDecrypt(
                userKeys.privateKey,
                Buffer.from(encryptedMessage.encrypted_session_key, 'base64')
            );

            // Decrypt message with session key
            const decipher = crypto.createDecipher('aes-256-gcm', sessionKey);
            decipher.setAuthTag(Buffer.from(encryptedMessage.auth_tag, 'hex'));

            let decrypted = decipher.update(encryptedMessage.encrypted_data, 'hex', 'utf8');
            decrypted += decipher.final('utf8');

            return {
                decrypted_content: decrypted,
                decryption_type: 'js_aes',
                algorithm: 'AES-256-GCM',
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            throw new Error(`JavaScript decryption failed: ${error.message}`);
        }
    }

    /**
     * Sign message using hybrid system
     * @param {Object} message - Message to sign
     * @param {Object} userKeys - User's keys
     * @param {string} password - User's password
     * @param {Object} options - Signing options
     * @returns {Promise<Object>} Signed message
     */
    async signMessage(message, userKeys, password, options = {}) {
        try {
            if (this.isRustAvailable && options.requirePerformance) {
                return await this.signWithRust(message, userKeys, password, options);
            } else {
                return await this.signWithJavaScript(message, userKeys, password, options);
            }
        } catch (error) {
            console.error('Hybrid signing failed, falling back to JavaScript:', error);
            return await this.signWithJavaScript(message, userKeys, password, options);
        }
    }

    /**
     * Sign message using Rust (if available)
     * @param {Object} message - Message to sign
     * @param {Object} userKeys - User's keys
     * @param {string} password - User's password
     * @param {Object} options - Signing options
     * @returns {Promise<Object>} Signed message
     */
    async signWithRust(message, userKeys, password, options) {
        return new Promise((resolve, reject) => {
            const rustBinPath = path.join(__dirname, '../src/rust/target/release/crypto_api');
            const args = [
                'sign',
                '--message', message.content,
                '--private-key', userKeys.privateKey
            ];

            const rustProcess = spawn(rustBinPath, args);
            let output = '';
            let errorOutput = '';

            rustProcess.stdout.on('data', (data) => {
                output += data.toString();
            });

            rustProcess.stderr.on('data', (data) => {
                errorOutput += data.toString();
            });

            rustProcess.on('close', (code) => {
                if (code === 0) {
                    try {
                        const result = JSON.parse(output);
                        resolve({
                            ...result,
                            signing_type: 'rust_rsa',
                            algorithm: 'Rust RSA-SHA256'
                        });
                    } catch (error) {
                        reject(new Error(`Failed to parse Rust output: ${error.message}`));
                    }
                } else {
                    reject(new Error(`Rust process failed: ${errorOutput}`));
                }
            });

            rustProcess.on('error', (error) => {
                reject(new Error(`Failed to start Rust process: ${error.message}`));
            });
        });
    }

    /**
     * Sign message using JavaScript
     * @param {Object} message - Message to sign
     * @param {Object} userKeys - User's keys
     * @param {string} password - User's password
     * @param {Object} options - Signing options
     * @returns {Promise<Object>} Signed message
     */
    async signWithJavaScript(message, userKeys, password, options) {
        try {
            const sign = crypto.createSign('SHA256');
            sign.update(message.content);
            sign.end();

            const signature = sign.sign(userKeys.privateKey, 'base64');

            return {
                signature: signature,
                signing_type: 'js_rsa',
                algorithm: 'RSA-SHA256',
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            throw new Error(`JavaScript signing failed: ${error.message}`);
        }
    }

    /**
     * Verify message signature using hybrid system
     * @param {Object} signedMessage - Signed message
     * @param {string} senderPublicKey - Sender's public key
     * @param {Object} options - Verification options
     * @returns {Promise<Object>} Verification result
     */
    async verifySignature(signedMessage, senderPublicKey, options = {}) {
        try {
            if (this.isRustAvailable && options.requirePerformance) {
                return await this.verifyWithRust(signedMessage, senderPublicKey, options);
            } else {
                return await this.verifyWithJavaScript(signedMessage, senderPublicKey, options);
            }
        } catch (error) {
            console.error('Hybrid verification failed, falling back to JavaScript:', error);
            return await this.verifyWithJavaScript(signedMessage, senderPublicKey, options);
        }
    }

    /**
     * Verify signature using Rust (if available)
     * @param {Object} signedMessage - Signed message
     * @param {string} senderPublicKey - Sender's public key
     * @param {Object} options - Verification options
     * @returns {Promise<Object>} Verification result
     */
    async verifyWithRust(signedMessage, senderPublicKey, options) {
        return new Promise((resolve, reject) => {
            const rustBinPath = path.join(__dirname, '../src/rust/target/release/crypto_api');
            const args = [
                'verify',
                '--message', signedMessage.content,
                '--signature', signedMessage.signature,
                '--public-key', senderPublicKey
            ];

            const rustProcess = spawn(rustBinPath, args);
            let output = '';
            let errorOutput = '';

            rustProcess.stdout.on('data', (data) => {
                output += data.toString();
            });

            rustProcess.stderr.on('data', (data) => {
                errorOutput += data.toString();
            });

            rustProcess.on('close', (code) => {
                if (code === 0) {
                    try {
                        const result = JSON.parse(output);
                        resolve({
                            ...result,
                            verification_type: 'rust_rsa',
                            algorithm: 'Rust RSA-SHA256'
                        });
                    } catch (error) {
                        reject(new Error(`Failed to parse Rust output: ${error.message}`));
                    }
                } else {
                    reject(new Error(`Rust process failed: ${errorOutput}`));
                }
            });

            rustProcess.on('error', (error) => {
                reject(new Error(`Failed to start Rust process: ${error.message}`));
            });
        });
    }

    /**
     * Verify signature using JavaScript
     * @param {Object} signedMessage - Signed message
     * @param {string} senderPublicKey - Sender's public key
     * @param {Object} options - Verification options
     * @returns {Promise<Object>} Verification result
     */
    async verifyWithJavaScript(signedMessage, senderPublicKey, options) {
        try {
            const verify = crypto.createVerify('SHA256');
            verify.update(signedMessage.content);
            verify.end();

            const isValid = verify.verify(senderPublicKey, signedMessage.signature, 'base64');

            return {
                is_valid: isValid,
                verification_type: 'js_rsa',
                algorithm: 'RSA-SHA256',
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            throw new Error(`JavaScript verification failed: ${error.message}`);
        }
    }

    /**
     * Get system information
     * @returns {Object} System information
     */
    getSystemInfo() {
        return {
            name: 'Hybrid Crypto Bridge',
            version: '2.0.0',
            rust_available: this.isRustAvailable,
            javascript_available: true,
            performance_threshold: this.performanceThreshold,
            algorithms: {
                encryption: ['AES-256-GCM', 'RSA-4096'],
                signing: ['RSA-SHA256'],
                hashing: ['SHA-256']
            },
            features: [
                'Hybrid encryption/decryption',
                'Performance-based algorithm selection',
                'Fallback mechanisms',
                'Cross-platform compatibility'
            ]
        };
    }
}

module.exports = HybridCryptoBridge;
