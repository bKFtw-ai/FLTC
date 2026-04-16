import { Card, EmptyState, StatusBadge } from "./ui.jsx";

export function StoreSection({ products }) {
  return (
    <Card>
      <div className="section-heading">
        <h2>Store Inventory</h2>
        <p className="muted">Product counts and low-stock alerts.</p>
      </div>

      {products.length === 0 ? (
        <EmptyState>No products found.</EmptyState>
      ) : (
        <div className="product-grid">
          {products.map((product) => (
            <article className="product-card" key={product.id}>
              <div>
                <strong>{product.name}</strong>
                <span>{product.category}</span>
              </div>
              <div className="product-card__meta">
                <span>${Number(product.price).toFixed(2)}</span>
                <StatusBadge tone={product.stock <= 8 ? "warning" : "neutral"}>Stock: {product.stock}</StatusBadge>
              </div>
            </article>
          ))}
        </div>
      )}
    </Card>
  );
}
