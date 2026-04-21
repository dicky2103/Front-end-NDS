import styles from "../style/main-page.module.css";

type Props = {
  label: string;
};

export default function Node({ label }: Props) {
  return (
    <div className="flex flex-col items-center">
      <div className={styles.node}>📊</div>
      <p className="mt-2 text-sm">{label}</p>
      <p className="text-green-400 text-sm">100%</p>
    </div>
  );
}