-- Keep the amount in dollars and cents.
CREATE TABLE IF NOT EXISTS expenses
(
    id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    amount      numeric(10, 2) NOT NULL CHECK (amount > 0),
    category    varchar(50) NOT NULL CHECK (trim(category) <> ''),
    spent_on    date NOT NULL,
    description varchar(250) NOT NULL DEFAULT ''
);
