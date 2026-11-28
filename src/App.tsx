import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { CreatePostFormValues, Post, User } from "./types/blog";
import "./style.css";

const API_BASE_URL = "https://jsonplaceholder.typicode.com";

export function App() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loadingPosts, setLoadingPosts] = useState<boolean>(false);
  const [postsError, setPostsError] = useState<string | null>(null);

  const [selectedPostId, setSelectedPostId] = useState<number | null>(null);
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [selectedAuthor, setSelectedAuthor] = useState<User | null>(null);
  const [loadingDetails, setLoadingDetails] = useState<boolean>(false);

  const [createdPostId, setCreatedPostId] = useState<number | null>(null);
  const [isCreating, setIsCreating] = useState<boolean>(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreatePostFormValues>({
    defaultValues: {
      title: "",
      body: "",
    },
  });

  const loadPosts = async () => {
    setLoadingPosts(true);
    setPostsError(null);

    try {
      const response = await fetch(`${API_BASE_URL}/posts?_limit=10`);

      if (!response.ok) {
        throw new Error(
          `Помилка HTTP: ${response.status} — не вдалося завантажити пости.`
        );
      }

      const data: Post[] = await response.json();
      setPosts(data);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Невідома помилка під час завантаження постів.";
      setPostsError(message);
    } finally {
      setLoadingPosts(false);
    }
  };

  useEffect(() => {
    loadPosts();
  }, []);

  useEffect(() => {
    if (selectedPostId === null) {
      setSelectedPost(null);
      setSelectedAuthor(null);
      return;
    }

    const controller = new AbortController();

    const loadPostDetails = async () => {
      setLoadingDetails(true);
      setSelectedAuthor(null);

      try {
        const postResponse = await fetch(
          `${API_BASE_URL}/posts/${selectedPostId}`,
          { signal: controller.signal }
        );

        if (!postResponse.ok) {
          throw new Error(`Помилка HTTP: ${postResponse.status}`);
        }

        const postData: Post = await postResponse.json();
        setSelectedPost(postData);

        const userResponse = await fetch(
          `${API_BASE_URL}/users/${postData.userId}`,
          { signal: controller.signal }
        );

        if (!userResponse.ok) {
          throw new Error(`Помилка HTTP: ${userResponse.status}`);
        }

        const userData: User = await userResponse.json();
        setSelectedAuthor(userData);
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") {
          return;
        }
        console.error("Помилка завантаження деталей поста:", error);
      } finally {
        if (!controller.signal.aborted) {
          setLoadingDetails(false);
        }
      }
    };

    loadPostDetails();

    return () => {
      controller.abort();
    };
  }, [selectedPostId]);

  const onCreatePost = async (formData: CreatePostFormValues) => {
    setIsCreating(true);
    setCreatedPostId(null);

    try {
      const response = await fetch(`${API_BASE_URL}/posts`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: formData.title,
          body: formData.body,
          userId: 1,
        }),
      });

      if (!response.ok) {
        throw new Error(`Помилка HTTP: ${response.status}`);
      }

      const createdPost: Post = await response.json();
      const newPost: Post = {
        ...createdPost,
        id: posts.some((p) => p.id === createdPost.id)
          ? Date.now()
          : createdPost.id,
        userId: createdPost.userId ?? 1,
      };

      setPosts((prev) => [newPost, ...prev]);
      setCreatedPostId(createdPost.id);
      reset();
    } catch (error) {
      console.error("Помилка створення поста:", error);
    } finally {
      setIsCreating(false);
    }
  };

  const handleDeletePost = async (id: number) => {
    setDeletingId(id);

    try {
      const response = await fetch(`${API_BASE_URL}/posts/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error(`Помилка HTTP: ${response.status}`);
      }

      setPosts((prev) => prev.filter((post) => post.id !== id));

      if (selectedPostId === id) {
        setSelectedPostId(null);
      }
    } catch (error) {
      console.error("Помилка видалення поста:", error);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="page-shell">
      <header className="card page-header">
        <div className="header-badges">
          <span className="badge badge--primary">Домашнє завдання №9</span>
          <span className="badge">
            Fetch API · React Hook Form · AbortController
          </span>
        </div>
        <h1 className="page-title">Панель керування блогом</h1>
        <p className="page-subtitle">
          Шаблон інтерфейсу для роботи з JSONPlaceholder (
          <code className="code-inline">
            https://jsonplaceholder.typicode.com
          </code>
          ): завантаження постів, створення нового поста, видалення та перегляд
          деталей автора.
        </p>
      </header>

      <main className="dashboard-grid">
        <div className="stack">
          <section className="card stack" aria-labelledby="create-post-heading">
            <h2 id="create-post-heading" className="section-title">
              Створити новий пост (POST)
            </h2>

            <form
              id="post-form"
              className="post-form"
              onSubmit={handleSubmit(onCreatePost)}
              aria-labelledby="create-post-heading"
              noValidate
            >
              <div className="form-field">
                <label htmlFor="post-title">
                  Назва поста (Title) <span aria-hidden="true">*</span>
                </label>
                <input
                  id="post-title"
                  type="text"
                  placeholder="Наприклад: Як працює AbortController у Fetch API"
                  aria-invalid={Boolean(errors.title)}
                  aria-describedby="post-title-hint post-title-error"
                  className={errors.title ? "input-error" : undefined}
                  {...register("title", {
                    required: "Назва поста є обов'язковою",
                    minLength: {
                      value: 3,
                      message: "Мінімальна довжина назви — 3 символи",
                    },
                  })}
                />
                <p id="post-title-hint" className="field-hint">
                  Обов'язкове поле. У React підключіть через{" "}
                  <code className="code-inline">{`{...register("title")}`}</code>.
                </p>
                <p id="post-title-error" className="field-error">
                  {errors.title?.message}
                </p>
              </div>

              <div className="form-field">
                <label htmlFor="post-body">
                  Текст поста (Body) <span aria-hidden="true">*</span>
                </label>
                <textarea
                  id="post-body"
                  rows={4}
                  placeholder="Введіть основний текст публікації..."
                  aria-invalid={Boolean(errors.body)}
                  aria-describedby="post-body-hint post-body-error"
                  className={errors.body ? "input-error" : undefined}
                  {...register("body", {
                    required: "Текст поста є обов'язковим",
                    minLength: {
                      value: 10,
                      message: "Мінімальна довжина тексту — 10 символів",
                    },
                  })}
                />
                <p id="post-body-hint" className="field-hint">
                  Обов'язкове поле. У React підключіть через{" "}
                  <code className="code-inline">{`{...register("body")}`}</code>.
                </p>
                <p id="post-body-error" className="field-error">
                  {errors.body?.message}
                </p>
              </div>

              <button
                type="submit"
                className="btn-primary btn-full"
                disabled={isCreating}
              >
                {isCreating ? "Публікація..." : "Опублікувати пост"}
              </button>
            </form>

            {createdPostId !== null && (
              <div
                className="alert alert--success"
                role="status"
                aria-live="polite"
              >
                Успішно створено пост з ID: {createdPostId}
              </div>
            )}
          </section>

          <section className="card stack" aria-labelledby="posts-list-heading">
            <div className="section-header">
              <h2 id="posts-list-heading" className="section-title">
                Список постів ({posts.length})
              </h2>
              <button
                type="button"
                className="btn-primary"
                onClick={loadPosts}
                disabled={loadingPosts}
              >
                Завантажити пости
              </button>
            </div>

            {loadingPosts && (
              <div className="loading-box">
                <span>Завантаження постів...</span>
                <progress
                  className="loading-bar"
                  aria-label="Завантаження списку постів"
                />
              </div>
            )}

            {postsError && (
              <div className="alert alert--error" role="alert">
                {postsError}
              </div>
            )}

            <ul className="posts-list">
              {posts.map((post) => {
                const isSelected = post.id === selectedPostId;
                return (
                  <li
                    key={post.id}
                    className={`post-item${
                      isSelected ? " post-item--selected" : ""
                    }`}
                  >
                    <div className="post-item__content">
                      <span className="post-item__meta">
                        Пост #{post.id} · Автор #{post.userId}
                      </span>
                      <h3 className="post-item__title">{post.title}</h3>
                      <p className="post-item__excerpt">
                        {post.body.length > 95
                          ? `${post.body.slice(0, 95)}...`
                          : post.body}
                      </p>
                    </div>
                    <div className="post-item__actions">
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => setSelectedPostId(post.id)}
                      >
                        Деталі
                      </button>
                      <button
                        type="button"
                        className="btn-danger"
                        disabled={deletingId === post.id}
                        onClick={() => handleDeletePost(post.id)}
                      >
                        {deletingId === post.id ? "Видалення..." : "Видалити"}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>

        <aside className="stack" aria-labelledby="post-details-heading">
          <section className="card stack">
            <h2 id="post-details-heading" className="section-title">
              Деталі поста та автор
            </h2>

            {loadingDetails && (
              <div className="loading-box">
                <span>Завантаження деталей поста та автора...</span>
                <progress
                  className="loading-bar"
                  aria-label="Завантаження деталей поста"
                />
              </div>
            )}

            {!loadingDetails && selectedPost ? (
              <article className="details-card">
                <div className="details-card__header">
                  <span className="badge badge--primary">
                    Пост #{selectedPost.id}
                  </span>
                  <span className="badge">
                    GET /posts/{selectedPost.id} + /users/{selectedPost.userId}
                  </span>
                </div>

                <h3 className="details-card__title">{selectedPost.title}</h3>

                <p className="details-card__body">{selectedPost.body}</p>

                <div className="author-box">
                  <p className="author-box__label">Інформація про автора</p>
                  {selectedAuthor ? (
                    <p className="author-box__info">
                      Автор: <strong>{selectedAuthor.name}</strong> (Email:{" "}
                      <a href={`mailto:${selectedAuthor.email}`}>
                        {selectedAuthor.email}
                      </a>
                      )
                    </p>
                  ) : (
                    <p className="author-box__info">
                      Дані автора недоступні.
                    </p>
                  )}
                </div>
              </article>
            ) : (
              !loadingDetails && (
                <div className="empty-state">
                  <p className="empty-state__title">Пост ще не обрано</p>
                  <p>
                    Оберіть будь-який пост у списку ліворуч, щоб завантажити його
                    текст та дані автора з захистом через{" "}
                    <code className="code-inline">AbortController</code>.
                  </p>
                </div>
              )
            )}
          </section>
        </aside>
      </main>
    </div>
  );
}

export default App;
