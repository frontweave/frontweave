const ProductDetails = () => (
  <section>
    <h2>Détail produit heh</h2>
    <p data-testid="catalog-details-release">
      {import.meta.env.VITE_RELEASE ?? "dev"}
    </p>
  </section>
);

export default ProductDetails;
