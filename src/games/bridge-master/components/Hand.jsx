import tapHand from "../assets/tap-hand.svg?inline";

// The same glove is used on the intro, in the guide and as the mouse pointer.
export default function Hand({ className = "tour-hand-art", width = 46, height = 58 }) {
  return <img className={className} src={tapHand} alt="" width={width} height={height} draggable={false} />;
}
