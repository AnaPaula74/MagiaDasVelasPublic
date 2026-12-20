import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";

import { useAuth } from "../hooks/useAuth";
import { useToast } from "../hooks/useToast";

import {
  createReview,
  deleteReview,
  getProductReviews,
  updateReview,
} from "../services/reviewService";

import type { Review, ReviewAverage } from "../types/review";

import { getApiErrorMessage } from "../utils/validation";

interface ReviewsSectionProps {
  productId: number;
}

export function ReviewsSection({ productId }: ReviewsSectionProps) {
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [reviews, setReviews] = useState<Review[]>([]);
  const [average, setAverage] = useState<ReviewAverage>({
    average: 0,
    totalRatings: 0,
  });

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [editingReviewId, setEditingReviewId] = useState<number | null>(null);

  const [touched, setTouched] = useState({
    comment: false,
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const userAlreadyReviewed = useMemo(() => {
    return reviews.some((review) => review.user_id === user?.id);
  }, [reviews, user]);

  const commentError =
    touched.comment && comment.trim() && comment.trim().length < 3
      ? "Comentário deve ter pelo menos 3 caracteres."
      : touched.comment && comment.trim().length > 1000
        ? "Comentário deve ter no máximo 1000 caracteres."
        : "";

  const isFormValid = !commentError && rating >= 1 && rating <= 5;

  const loadReviews = useCallback(async () => {
    try {
      setLoading(true);

      const data = await getProductReviews(productId);

      setReviews(data.reviews);
      setAverage(data.average);
    } catch (error) {
      showToast(
        getApiErrorMessage(error, "Não foi possível carregar as avaliações."),
        "error"
      );
    } finally {
      setLoading(false);
    }
  }, [productId, showToast]);

  useEffect(() => {
    void loadReviews();
  }, [loadReviews]);

  function resetForm() {
    setRating(5);
    setComment("");
    setEditingReviewId(null);
    setTouched({
      comment: false,
    });
  }

  function handleEdit(review: Review) {
    setEditingReviewId(review.id);
    setRating(review.rating);
    setComment(review.comment ?? "");
    setTouched({
      comment: true,
    });
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();

    setTouched({
      comment: true,
    });

    if (!isFormValid) return;

    if (!editingReviewId && userAlreadyReviewed) {
      showToast("Você já avaliou este produto.", "error");
      return;
    }

    try {
      setSaving(true);

      if (editingReviewId) {
        await updateReview(editingReviewId, {
          rating,
          comment: comment.trim(),
        });

        showToast("Avaliação atualizada com sucesso!", "success");
      } else {
        await createReview({
          productId,
          rating,
          comment: comment.trim(),
        });

        showToast("Avaliação criada com sucesso!", "success");
      }

      resetForm();
      await loadReviews();
    } catch (error) {
      showToast(
        getApiErrorMessage(error, "Não foi possível salvar a avaliação."),
        "error"
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(reviewId: number) {
    const confirmed = window.confirm(
      "Tem certeza que deseja remover esta avaliação?"
    );

    if (!confirmed) return;

    try {
      await deleteReview(reviewId);
      showToast("Avaliação removida com sucesso!", "success");
      await loadReviews();
    } catch (error) {
      showToast(
        getApiErrorMessage(error, "Não foi possível remover a avaliação."),
        "error"
      );
    }
  }

  return (
    <section className="mx-auto mt-10 max-w-6xl">
      <div className="surface-card rounded-lg p-6">
        <p className="page-eyebrow">Opiniões</p>
        <h2 className="mt-2 text-3xl font-bold text-lunar-ink">
          Avaliações
        </h2>

        <p className="mt-2 text-[#6f6256]">
          Média:{" "}
          <strong className="text-lunar-ink">
            {Number(average.average).toFixed(1)}
          </strong>{" "}
          / 5 — {average.totalRatings} avaliação(ões)
        </p>

        {isAuthenticated ? (
          !editingReviewId && userAlreadyReviewed ? (
            <p className="mt-6 rounded border border-lunar-sand/60 bg-lunar-light/70 p-4 text-[#6f6256]">
              Você já avaliou este produto. Edite sua avaliação abaixo, se
              quiser.
            </p>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="mt-6 rounded border border-lunar-sand/70 bg-lunar-light/48 p-4"
              noValidate
            >
              <h3 className="text-lg font-semibold text-lunar-ink">
                {editingReviewId ? "Editar avaliação" : "Avaliar produto"}
              </h3>

              <div className="mt-4 grid gap-4 sm:grid-cols-[140px_1fr]">
                <div>
                  <label htmlFor="ReviewsSection-field-194" className="text-sm font-medium text-lunar-ink">
                    Nota
                  </label>

                  <select id="ReviewsSection-field-194"
                    value={rating}
                    onChange={(event) => setRating(Number(event.target.value))}
                    className="field-control"
                  >
                    <option value={5}>5 estrelas</option>
                    <option value={4}>4 estrelas</option>
                    <option value={3}>3 estrelas</option>
                    <option value={2}>2 estrelas</option>
                    <option value={1}>1 estrela</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="ReviewsSection-field-212" className="text-sm font-medium text-lunar-ink">
                    Comentário
                  </label>

                  <input id="ReviewsSection-field-212"
                    value={comment}
                    onChange={(event) => setComment(event.target.value)}
                    onBlur={() =>
                      setTouched({
                        comment: true,
                      })
                    }
                    className={`field-control ${
                      commentError
                        ? "border-red-400 focus:border-red-600"
                        : touched.comment && !commentError
                          ? "border-green-400 focus:border-green-600"
                          : "border-zinc-200 focus:border-[#c9965a]"
                    }`}
                    placeholder="Conte sua experiência"
                  />

                  {commentError && (
                    <p className="mt-1 text-xs text-red-600">
                      {commentError}
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                <button
                  disabled={saving || !isFormValid}
                  className="primary-button"
                >
                  {saving
                    ? "Salvando..."
                    : editingReviewId
                      ? "Atualizar avaliação"
                      : "Enviar avaliação"}
                </button>

                {editingReviewId && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="secondary-button"
                  >
                    Cancelar
                  </button>
                )}
              </div>
            </form>
          )
        ) : (
          <p className="mt-6 rounded border border-lunar-sand/60 bg-lunar-light/70 p-4 text-[#6f6256]">
            Faça login para avaliar este produto.
          </p>
        )}

        {loading && (
          <p className="mt-6 text-[#6f6256]">Carregando avaliações...</p>
        )}

        {!loading && reviews.length === 0 && (
          <p className="mt-6 text-[#6f6256]">
            Este produto ainda não possui avaliações.
          </p>
        )}

        <div className="mt-6 space-y-4">
          {reviews.map((review) => {
            const isOwner = user?.id === review.user_id;

            return (
              <article
                key={review.id}
                className="rounded border border-lunar-sand/60 bg-lunar-light/50 p-4"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h3 className="font-semibold text-lunar-ink">
                      {review.name ?? "Usuário"}
                    </h3>

                    <p className="mt-1 text-sm text-lunar-gold">
                      {"★".repeat(review.rating)}
                      {"☆".repeat(5 - review.rating)}
                    </p>

                    {review.comment && (
                      <p className="mt-3 text-[#6f6256]">
                        {review.comment}
                      </p>
                    )}
                  </div>

                  {isOwner && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleEdit(review)}
                        className="secondary-button px-4 py-2 text-sm"
                      >
                        Editar
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(review.id)}
                        className="danger-button px-4 py-2 text-sm"
                      >
                        Remover
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
