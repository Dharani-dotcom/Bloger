import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import admin from 'firebase-admin';
import { getFirestore, Firestore } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
import crypto from 'crypto';

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Use JSON middleware for API routes
  app.use(express.json());

  // Load configuration
  const configPath = path.join(process.cwd(), 'firebase-applet-config.json');
  let firebaseConfig: any = {};
  if (fs.existsSync(configPath)) {
    firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  } else {
    firebaseConfig = {
      apiKey: process.env.FIREBASE_API_KEY || '',
      authDomain: process.env.FIREBASE_AUTH_DOMAIN || '',
      projectId: process.env.FIREBASE_PROJECT_ID || 'nifty-hue-c8gvj',
      storageBucket: process.env.FIREBASE_STORAGE_BUCKET || '',
      messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID || '',
      appId: process.env.FIREBASE_APP_ID || '',
      firestoreDatabaseId: process.env.FIREBASE_DATABASE_ID || 'ai-studio-blogplatform-b382ca70-4f0b-4210-ac24-577cd0ec591d'
    };
  }

  // Initialize Firebase Admin SDK
  const adminApp = admin.initializeApp({
    projectId: firebaseConfig.projectId
  });

  let db: Firestore;
  try {
    if (firebaseConfig.firestoreDatabaseId) {
      db = getFirestore(adminApp, firebaseConfig.firestoreDatabaseId);
    } else {
      db = getFirestore(adminApp);
    }
  } catch (err) {
    console.error("Error initializing with databaseId, falling back to default:", err);
    db = getFirestore(adminApp);
  }

  // Simple in-memory session store: token -> user profile
  interface SessionUser {
    uid: string;
    email: string;
    displayName: string;
  }
  const sessions = new Map<string, SessionUser>();

  // Request-scoped custom extension for Express request
  interface AuthenticatedRequest extends express.Request {
    user?: SessionUser;
  }

  // Middleware to authenticate API requests
  const authenticate = (req: AuthenticatedRequest, res: express.Response, next: express.NextFunction) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Unauthorized: Missing or invalid authorization header' });
      return;
    }
    const token = authHeader.split(' ')[1];
    const session = sessions.get(token);
    if (!session) {
      res.status(401).json({ error: 'Session expired or invalid' });
      return;
    }
    req.user = session;
    next();
  };

  // --- API Routes ---

  // Auth: Register
  app.post('/api/auth/register', async (req, res) => {
    try {
      const { email, password, displayName } = req.body;
      if (!email || !password || !displayName) {
        res.status(400).json({ error: 'Email, password, and display name are required' });
        return;
      }

      // Create user in Firebase Auth
      const userRecord = await getAuth(adminApp).createUser({
        email,
        password,
        displayName
      });

      // Automatically generate a session and log them in
      const token = crypto.randomBytes(32).toString('hex');
      const userProfile: SessionUser = {
        uid: userRecord.uid,
        email: userRecord.email || email,
        displayName: userRecord.displayName || displayName
      };

      sessions.set(token, userProfile);

      res.status(201).json({
        token,
        user: userProfile
      });
    } catch (error: any) {
      console.error('Registration error:', error);
      res.status(400).json({ error: error.message || 'Registration failed' });
    }
  });

  // Auth: Login
  app.post('/api/auth/login', async (req, res) => {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        res.status(400).json({ error: 'Email and password are required' });
        return;
      }

      // We verify user password via Firebase Auth REST API (since admin SDK does not support sign-in)
      const apiKey = firebaseConfig.apiKey;
      if (!apiKey) {
        res.status(500).json({ error: 'Firebase API key is not configured' });
        return;
      }

      const response = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password, returnSecureToken: true })
        }
      );

      const data = await response.json();
      if (!response.ok) {
        const errMsg = data.error?.message || 'Authentication failed';
        res.status(401).json({ error: errMsg });
        return;
      }

      const uid = data.localId;
      const userRecord = await getAuth(adminApp).getUser(uid);

      const token = crypto.randomBytes(32).toString('hex');
      const userProfile: SessionUser = {
        uid,
        email: userRecord.email || email,
        displayName: userRecord.displayName || 'Blogger'
      };

      sessions.set(token, userProfile);

      res.json({
        token,
        user: userProfile
      });
    } catch (error: any) {
      console.error('Login error:', error);
      res.status(500).json({ error: error.message || 'Login failed' });
    }
  });

  // Auth: Logout
  app.post('/api/auth/logout', authenticate, (req: AuthenticatedRequest, res) => {
    const authHeader = req.headers.authorization!;
    const token = authHeader.split(' ')[1];
    sessions.delete(token);
    res.json({ success: true, message: 'Logged out successfully' });
  });

  // Auth: Get Current User
  app.get('/api/auth/me', authenticate, (req: AuthenticatedRequest, res) => {
    res.json({ user: req.user });
  });

  // --- Blog Posts Routes ---

  // Get all blog posts
  app.get('/api/posts', async (req, res) => {
    try {
      const postsSnapshot = await db.collection('posts').orderBy('createdAt', 'desc').get();
      const posts: any[] = [];
      postsSnapshot.forEach(doc => {
        const data = doc.data();
        posts.push({
          id: doc.id,
          ...data
        });
      });
      res.json(posts);
    } catch (error: any) {
      console.error('Fetch posts error:', error);
      res.status(500).json({ error: 'Failed to fetch posts' });
    }
  });

  // Get a single blog post
  app.get('/api/posts/:postId', async (req, res) => {
    try {
      const postRef = db.collection('posts').doc(req.params.postId);
      const postDoc = await postRef.get();
      if (!postDoc.exists) {
        res.status(404).json({ error: 'Post not found' });
        return;
      }
      res.json({
        id: postDoc.id,
        ...postDoc.data()
      });
    } catch (error: any) {
      console.error('Fetch post detail error:', error);
      res.status(500).json({ error: 'Failed to fetch post details' });
    }
  });

  // Create a blog post (authenticated)
  app.post('/api/posts', authenticate, async (req: AuthenticatedRequest, res) => {
    try {
      const { title, content, tags } = req.body;
      if (!title || !content) {
        res.status(400).json({ error: 'Title and content are required' });
        return;
      }

      const postData = {
        title,
        content,
        tags: Array.isArray(tags) ? tags : [],
        authorId: req.user!.uid,
        authorName: req.user!.displayName,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      const docRef = await db.collection('posts').add(postData);
      res.status(201).json({
        id: docRef.id,
        ...postData
      });
    } catch (error: any) {
      console.error('Create post error:', error);
      res.status(500).json({ error: 'Failed to create post' });
    }
  });

  // Edit a blog post (authenticated)
  app.put('/api/posts/:postId', authenticate, async (req: AuthenticatedRequest, res) => {
    try {
      const { title, content, tags } = req.body;
      if (!title || !content) {
        res.status(400).json({ error: 'Title and content are required' });
        return;
      }

      const postRef = db.collection('posts').doc(req.params.postId);
      const postDoc = await postRef.get();
      if (!postDoc.exists) {
        res.status(404).json({ error: 'Post not found' });
        return;
      }

      const currentPost = postDoc.data()!;
      if (currentPost.authorId !== req.user!.uid) {
        res.status(403).json({ error: 'Forbidden: You are not the author of this post' });
        return;
      }

      const updatedData = {
        title,
        content,
        tags: Array.isArray(tags) ? tags : [],
        updatedAt: new Date().toISOString()
      };

      await postRef.update(updatedData);
      res.json({
        id: postRef.id,
        ...currentPost,
        ...updatedData
      });
    } catch (error: any) {
      console.error('Update post error:', error);
      res.status(500).json({ error: 'Failed to update post' });
    }
  });

  // Delete a blog post (authenticated)
  app.delete('/api/posts/:postId', authenticate, async (req: AuthenticatedRequest, res) => {
    try {
      const postRef = db.collection('posts').doc(req.params.postId);
      const postDoc = await postRef.get();
      if (!postDoc.exists) {
        res.status(404).json({ error: 'Post not found' });
        return;
      }

      const currentPost = postDoc.data()!;
      if (currentPost.authorId !== req.user!.uid) {
        res.status(403).json({ error: 'Forbidden: You are not the author of this post' });
        return;
      }

      // Delete comments under the post
      const commentsSnapshot = await postRef.collection('comments').get();
      const batch = db.batch();
      commentsSnapshot.forEach(commentDoc => {
        batch.delete(commentDoc.ref);
      });
      batch.delete(postRef);
      await batch.commit();

      res.json({ success: true, message: 'Post and all associated comments deleted successfully' });
    } catch (error: any) {
      console.error('Delete post error:', error);
      res.status(500).json({ error: 'Failed to delete post' });
    }
  });

  // --- Comments Routes ---

  // Get comments for a post
  app.get('/api/posts/:postId/comments', async (req, res) => {
    try {
      const commentsSnapshot = await db
        .collection('posts')
        .doc(req.params.postId)
        .collection('comments')
        .orderBy('createdAt', 'asc')
        .get();

      const comments: any[] = [];
      commentsSnapshot.forEach(doc => {
        comments.push({
          id: doc.id,
          ...doc.data()
        });
      });
      res.json(comments);
    } catch (error: any) {
      console.error('Fetch comments error:', error);
      res.status(500).json({ error: 'Failed to fetch comments' });
    }
  });

  // Add a comment to a post (authenticated)
  app.post('/api/posts/:postId/comments', authenticate, async (req: AuthenticatedRequest, res) => {
    try {
      const { content } = req.body;
      if (!content) {
        res.status(400).json({ error: 'Comment content is required' });
        return;
      }

      const postRef = db.collection('posts').doc(req.params.postId);
      const postDoc = await postRef.get();
      if (!postDoc.exists) {
        res.status(404).json({ error: 'Post not found' });
        return;
      }

      const commentData = {
        postId: req.params.postId,
        content,
        authorId: req.user!.uid,
        authorName: req.user!.displayName,
        createdAt: new Date().toISOString()
      };

      const docRef = await postRef.collection('comments').add(commentData);
      res.status(201).json({
        id: docRef.id,
        ...commentData
      });
    } catch (error: any) {
      console.error('Add comment error:', error);
      res.status(500).json({ error: 'Failed to add comment' });
    }
  });

  // Delete a comment (authenticated)
  app.delete('/api/posts/:postId/comments/:commentId', authenticate, async (req: AuthenticatedRequest, res) => {
    try {
      const commentRef = db
        .collection('posts')
        .doc(req.params.postId)
        .collection('comments')
        .doc(req.params.commentId);

      const commentDoc = await commentRef.get();
      if (!commentDoc.exists) {
        res.status(404).json({ error: 'Comment not found' });
        return;
      }

      const currentComment = commentDoc.data()!;
      // Allow deletion if the user is either the comment author or the post author
      if (currentComment.authorId !== req.user!.uid) {
        const postDoc = await db.collection('posts').doc(req.params.postId).get();
        const currentPost = postDoc.data();
        if (!currentPost || currentPost.authorId !== req.user!.uid) {
          res.status(403).json({ error: 'Forbidden: You are not authorized to delete this comment' });
          return;
        }
      }

      await commentRef.delete();
      res.json({ success: true, message: 'Comment deleted successfully' });
    } catch (error: any) {
      console.error('Delete comment error:', error);
      res.status(500).json({ error: 'Failed to delete comment' });
    }
  });


  // --- Vite Dev Middleware / Static Build serving ---

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
