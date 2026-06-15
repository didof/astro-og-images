export function Card({ title }: { title: string }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        padding: 80,
        background: "#101014",
        color: "white",
        fontFamily: "Inter",
        fontSize: 72,
        fontWeight: 700,
      }}
    >
      {title}
    </div>
  );
}
