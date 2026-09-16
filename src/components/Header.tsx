type HeaderProps = {
  title: string;
};

function Header({ title }: HeaderProps) {
  return (
    <header className="bg-red-700 px-6 py-4 text-center text-white">
      <h1 className="text-3xl font-bold">{title}</h1>
    </header>
  );
}

export default Header;
