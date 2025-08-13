const crypto = require('crypto');
const cryptoService = require('./cryptoService');

class MessageService {
    constructor() {
        this.userInboxes = new Map(); // In-memory storage for demo
        this.messageQueue = new Map(); // Queue for pending messages
    }

    /**
     * Send a message with end-to-end encryption
     * @param {Object} messageData - Message data
     * @param {string} messageData.from - Sender ID
     * @param {string} messageData.to - Recipient ID
     * @param {string} messageData.content - Message content
     * @param {string} messageData.exchangeId - Key exchange ID
     * @param {Object} messageData.encryptionData - Client-side encryption data
     * @returns {Object} Sent message
     */
    async sendMessage(messageData) {
        try {
            // Validate message data
            if (!messageData.from || !messageData.to || !messageData.content || !messageData.exchangeId) {
                throw new Error('Missing required message data');
            }

            // Verify key exchange exists and is active
            const exchangeData = await cryptoService.getSessionKey(messageData.exchangeId, messageData.from);
            if (!exchangeData) {
                throw new Error('Invalid or inactive key exchange');
            }

            // Create message instance with encrypted content
            const message = {
                id: this.generateMessageId(),
                from: messageData.from,
                to: messageData.to,
                content: messageData.content, // This should be encrypted on client side
                exchangeId: messageData.exchangeId,
                encryptionMetadata: messageData.encryptionData || {},
                timestamp: new Date().toISOString(),
                status: 'sent',
                type: 'encrypted'
            };

            // Store message in database (encrypted content)
            await this.storeMessage(message);

            // Add to recipient's inbox
            if (!this.userInboxes.has(message.to)) {
                this.userInboxes.set(message.to, new Map());
            }
            this.userInboxes.get(message.to).set(message.id, message);

            // Add to sender's sent messages
            if (!this.userInboxes.has(message.from)) {
                this.userInboxes.set(message.from, new Map());
            }
            this.userInboxes.get(message.from).set(message.id, message);

            console.log(`Message sent from ${message.from} to ${message.to} with exchange ${message.exchangeId}`);
            return message;

        } catch (error) {
            console.error('Error sending message:', error);
            throw error;
        }
    }

    /**
     * Get user's inbox messages
     * @param {string} userId - User ID
     * @param {Object} options - Query options
     * @returns {Array} List of messages
     */
    async getInboxMessages(userId, options = {}) {
        try {
            const userInbox = this.userInboxes.get(userId);
            if (!userInbox) {
                return [];
            }

            let messages = Array.from(userInbox.values())
                .filter(msg => msg.to === userId) // Only incoming messages
                .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

            // Apply filters
            if (options.status) {
                messages = messages.filter(msg => msg.status === options.status);
            }

            if (options.exchangeId) {
                messages = messages.filter(msg => msg.exchangeId === options.exchangeId);
            }

            // Apply pagination
            if (options.limit) {
                messages = messages.slice(0, options.limit);
            }

            return messages;
        } catch (error) {
            console.error('Error getting inbox messages:', error);
            throw error;
        }
    }

    /**
     * Get user's sent messages
     * @param {string} userId - User ID
     * @param {Object} options - Query options
     * @returns {Array} List of sent messages
     */
    async getSentMessages(userId, options = {}) {
        try {
            const userSent = this.userInboxes.get(userId);
            if (!userSent) {
                return [];
            }

            let messages = Array.from(userSent.values())
                .filter(msg => msg.from === userId) // Only sent messages
                .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

            // Apply filters
            if (options.status) {
                messages = messages.filter(msg => msg.status === options.status);
            }

            if (options.exchangeId) {
                messages = messages.filter(msg => msg.exchangeId === options.exchangeId);
            }

            // Apply pagination
            if (options.limit) {
                messages = messages.slice(0, options.limit);
            }

            return messages;
        } catch (error) {
            console.error('Error getting sent messages:', error);
            throw error;
        }
    }

    /**
     * Get conversation between two users
     * @param {string} user1Id - First user ID
     * @param {string} user2Id - Second user ID
     * @param {string} exchangeId - Key exchange ID
     * @returns {Array} Conversation messages
     */
    async getConversation(user1Id, user2Id, exchangeId) {
        try {
            const user1Inbox = this.userInboxes.get(user1Id);
            const user2Inbox = this.userInboxes.get(user2Id);

            if (!user1Inbox || !user2Inbox) {
                return [];
            }

            // Get messages from both users' inboxes
            const user1Messages = Array.from(user1Inbox.values())
                .filter(msg =>
                    (msg.from === user1Id && msg.to === user2Id) ||
                    (msg.from === user2Id && msg.to === user1Id)
                )
                .filter(msg => msg.exchangeId === exchangeId);

            const user2Messages = Array.from(user2Inbox.values())
                .filter(msg =>
                    (msg.from === user1Id && msg.to === user2Id) ||
                    (msg.from === user2Id && msg.to === user1Id)
                )
                .filter(msg => msg.exchangeId === exchangeId);

            // Combine and deduplicate messages
            const allMessages = [...user1Messages, ...user2Messages];
            const uniqueMessages = new Map();

            allMessages.forEach(msg => {
                if (!uniqueMessages.has(msg.id)) {
                    uniqueMessages.set(msg.id, msg);
                }
            });

            // Sort by timestamp
            return Array.from(uniqueMessages.values())
                .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

        } catch (error) {
            console.error('Error getting conversation:', error);
            throw error;
        }
    }

    /**
     * Mark message as read
     * @param {string} messageId - Message ID
     * @param {string} userId - User ID
     * @returns {Object} Updated message
     */
    async markMessageAsRead(messageId, userId) {
        try {
            const message = this.userInboxes.get(userId)?.get(messageId);
            if (!message) {
                throw new Error('Message not found');
            }

            if (message.to !== userId) {
                throw new Error('User not authorized to mark this message as read');
            }

            message.status = 'read';
            message.readAt = new Date().toISOString();

            console.log(`Message ${messageId} marked as read by user ${userId}`);
            return message;

        } catch (error) {
            console.error('Error marking message as read:', error);
            throw error;
        }
    }

    /**
     * Delete message
     * @param {string} messageId - Message ID
     * @param {string} userId - User ID
     * @returns {boolean} Success status
     */
    async deleteMessage(messageId, userId) {
        try {
            const message = this.userInboxes.get(userId)?.get(messageId);
            if (!message) {
                throw new Error('Message not found');
            }

            if (message.from !== userId && message.to !== userId) {
                throw new Error('User not authorized to delete this message');
            }

            // Remove from user's inbox
            this.userInboxes.get(userId).delete(messageId);

            console.log(`Message ${messageId} deleted by user ${userId}`);
            return true;

        } catch (error) {
            console.error('Error deleting message:', error);
            throw error;
        }
    }

    /**
     * Store message in database
     * @param {Object} message - Message to store
     */
    async storeMessage(message) {
        try {
            // In a real application, this would store in a database
            // For demo purposes, we'll just log it
            console.log(`Storing message: ${message.id} from ${message.from} to ${message.to}`);

            // Simulate database storage
            await new Promise(resolve => setTimeout(resolve, 10));

            return true;
        } catch (error) {
            console.error('Error storing message:', error);
            throw error;
        }
    }

    /**
     * Generate unique message ID
     * @returns {string} Message ID
     */
    generateMessageId() {
        return `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    /**
     * Get message statistics for a user
     * @param {string} userId - User ID
     * @returns {Object} Message statistics
     */
    async getMessageStats(userId) {
        try {
            const userInbox = this.userInboxes.get(userId);
            if (!userInbox) {
                return {
                    total: 0,
                    unread: 0,
                    sent: 0,
                    received: 0
                };
            }

            const messages = Array.from(userInbox.values());
            const received = messages.filter(msg => msg.to === userId);
            const sent = messages.filter(msg => msg.from === userId);
            const unread = received.filter(msg => msg.status === 'sent');

            return {
                total: messages.length,
                unread: unread.length,
                sent: sent.length,
                received: received.length
            };
        } catch (error) {
            console.error('Error getting message stats:', error);
            throw error;
        }
    }

    /**
     * Get system information
     * @returns {Object} System information
     */
    getSystemInfo() {
        return {
            service: 'End-to-End Encrypted Message Service',
            features: [
                'Client-side encryption/decryption',
                'Server-mediated key exchange',
                'Secure message storage',
                'Real-time message delivery',
                'Message status tracking'
            ],
            storage: {
                userInboxes: this.userInboxes.size,
                messageQueue: this.messageQueue.size
            }
        };
    }
}

module.exports = new MessageService();
