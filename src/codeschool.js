/* codeschool.js — v2.90: the Python and C school. Both languages share the exercises and tests; only the
 * explanations and programs differ. Programs are compiled to AVR and run on the simulator. No DOM. */
(function (root) {
  'use strict';
  var node = typeof module === 'object' && module.exports;
  var Py = node ? require('./py.js') : root.Py, Cc = node ? require('./cc.js') : root.Cc, AVR = node ? require('./avr.js') : root.Avr;
  function L(en, fa) { return { en: en, fa: fa }; }
  function T(i, o) { return { in: i, out: o }; }
  function lines() { return Array.prototype.join.call(arguments, '\n') + '\n'; }
  // a C program is almost always one main(): write only its body here
  function M() { return 'void main() {\n' + Array.prototype.map.call(arguments, function (l) { return '  ' + l; }).join('\n') + '\n}\n'; }

  var LESSONS = [
    { id: '1', title: L('Show something', 'چیزی را نشان بده'), input: [],
      task: L('Show three numbers: 10, then 20, then 30.', 'سه عدد را نشان بده: ۱۰، بعد ۲۰، بعد ۳۰.'), hint: L('One output line for each number.', 'برای هر عدد یک خط خروجی.'),
      tests: [T([], [10, 20, 30])],
      py: { text: L(['A program is a list of orders, done from top to bottom. print(x) shows a number.', 'A line that starts with # is a note for people; the computer skips it.'], ['برنامه فهرستی از دستورهاست که از بالا به پایین انجام می‌شود. ‏print(x) یک عدد را نشان می‌دهد.', 'خطی که با # شروع شود یادداشت برای آدم است و کامپیوتر از آن رد می‌شود.']),
        demo: lines('# two numbers, one after the other', 'print(5)', 'print(2 + 4)'), starter: lines('print(10)'), solution: lines('print(10)', 'print(20)', 'print(30)') },
      c: { text: L(['A C program starts at main(). The orders between { and } are done from top to bottom. PORTB = x; shows a number on the output port.', 'Every order ends with ; and // starts a note for people.'], ['برنامهٔ C از main()‎ شروع می‌شود. دستورهای بین { و } از بالا به پایین انجام می‌شوند. ‏PORTB = x;‎ یک عدد را روی درگاه خروجی نشان می‌دهد.', 'هر دستور با ; تمام می‌شود و // یادداشت برای آدم است.']),
        demo: M('// two numbers, one after the other', 'PORTB = 5;', 'PORTB = 2 + 4;'), starter: M('PORTB = 10;'), solution: M('PORTB = 10;', 'PORTB = 20;', 'PORTB = 30;') } },
    { id: '2', title: L('Variables and arithmetic', 'متغیر و حساب'), input: [],
      task: L('Make a = 12 and b = 5. Show their sum, their difference and their product.', 'a = 12 و b = 5 بساز. مجموع، تفاضل و حاصل‌ضرب‌شان را نشان بده.'), hint: L('a + b, a - b, a * b', 'a + b و a - b و a * b'),
      tests: [T([], [17, 7, 60])],
      py: { text: L(['A variable is a box with a name. a = 7 puts 7 in the box called a.', '+ - * work as in maths. // divides and drops the remainder; % gives the remainder.'], ['متغیر جعبه‌ای با یک اسم است. ‏a = 7 عدد ۷ را در جعبهٔ a می‌گذارد.', '‏+ - * مثل ریاضی‌اند. ‏// تقسیم می‌کند و باقی‌مانده را دور می‌ریزد و % باقی‌مانده را می‌دهد.']),
        demo: lines('a = 7', 'b = a * 3', 'a = a + 1', 'print(a)', 'print(b)'), starter: lines('a = 12', 'b = 5', 'print(a + b)'), solution: lines('a = 12', 'b = 5', 'print(a + b)', 'print(a - b)', 'print(a * b)') },
      c: { text: L(['A variable is a box with a name. Before using it you say its type: uint8_t is a whole number from 0 to 255.', '+ - * work as in maths. / divides and drops the remainder; % gives the remainder.'], ['متغیر جعبه‌ای با یک اسم است. قبل از استفاده نوعش را می‌گویی: ‏uint8_t عددی صحیح از ۰ تا ۲۵۵ است.', '‏+ - * مثل ریاضی‌اند. ‏/ تقسیم می‌کند و باقی‌مانده را دور می‌ریزد و % باقی‌مانده را می‌دهد.']),
        demo: M('uint8_t a = 7;', 'uint8_t b = a * 3;', 'a = a + 1;', 'PORTB = a;', 'PORTB = b;'), starter: M('uint8_t a = 12;', 'uint8_t b = 5;', 'PORTB = a + b;'), solution: M('uint8_t a = 12;', 'uint8_t b = 5;', 'PORTB = a + b;', 'PORTB = a - b;', 'PORTB = a * b;') } },
    { id: '3', title: L('Read the input', 'ورودی بخوان'), input: [6, 9],
      task: L('Read two numbers. Show their sum, then double the sum.', 'دو عدد بخوان. اول مجموع‌شان و بعد دو برابرِ مجموع را نشان بده.'), hint: L('Keep the sum in a variable and use it twice.', 'مجموع را در یک متغیر نگه دار و دو بار استفاده کن.'),
      tests: [T([3, 4], [7, 14]), T([10, 20], [30, 60]), T([0, 0], [0, 0]), T([50, 60], [110, 220])],
      py: { text: L(['read() takes the next number from the input. Each call takes a new one.', 'Store it in a variable if you need it more than once.'], ['‏read() عدد بعدی ورودی را برمی‌دارد. هر بار صدا زدن، یک عدد تازه می‌گیرد.', 'اگر بیش از یک بار لازمش داری، در متغیر نگهش دار.']),
        demo: lines('x = read()', 'y = read()', 'print(y)', 'print(x)'), starter: lines('a = read()', 'b = read()'), solution: lines('a = read()', 'b = read()', 's = a + b', 'print(s)', 'print(s * 2)') },
      c: { text: L(['PINB is the input port: each time you read it you get the next number.', 'Store it in a variable if you need it more than once.'], ['‏PINB درگاه ورودی است: هر بار خواندنش عدد بعدی را می‌دهد.', 'اگر بیش از یک بار لازمش داری، در متغیر نگهش دار.']),
        demo: M('uint8_t x = PINB;', 'uint8_t y = PINB;', 'PORTB = y;', 'PORTB = x;'), starter: M('uint8_t a = PINB;', 'uint8_t b = PINB;'), solution: M('uint8_t a = PINB;', 'uint8_t b = PINB;', 'uint8_t s = a + b;', 'PORTB = s;', 'PORTB = s * 2;') } },
    { id: '4', title: L('Only 8 bits', 'فقط ۸ بیت'), input: [200],
      task: L('Read a number of seconds. Show the whole minutes, then the seconds left over.', 'یک تعداد ثانیه بخوان. اول دقیقه‌های کامل و بعد ثانیه‌های باقی‌مانده را نشان بده.'), hint: L('Divide by 60 for minutes; the remainder (%) is what is left.', 'برای دقیقه بر ۶۰ تقسیم کن؛ باقی‌مانده (%) همان چیزی است که می‌ماند.'),
      tests: [T([200], [3, 20]), T([59], [0, 59]), T([60], [1, 0]), T([255], [4, 15])],
      py: { text: L(['This chip has 8 bits, so a number is 0 to 255. After 255 it starts again at 0: 200 + 100 gives 44. (Python on a PC does not do this; a small chip does.)', 'n // 10 is the tens, n % 10 is the last digit.'], ['این تراشه ۸ بیتی است، پس عدد از ۰ تا ۲۵۵ است. بعد از ۲۵۵ دوباره از ۰ شروع می‌شود: ۲۰۰ + ۱۰۰ می‌شود ۴۴. (پایتونِ کامپیوتر این‌طور نیست؛ تراشهٔ کوچک این‌طور است.)', '‏n // 10 دهگان و n % 10 رقم آخر است.']),
        demo: lines('n = read()', 'print(n + 100)', 'print(n // 10)', 'print(n % 10)'), starter: lines('s = read()'), solution: lines('s = read()', 'print(s // 60)', 'print(s % 60)') },
      c: { text: L(['uint8_t has 8 bits, so a number is 0 to 255. After 255 it starts again at 0: 200 + 100 gives 44.', 'n / 10 is the tens, n % 10 is the last digit.'], ['‏uint8_t هشت بیت دارد، پس عدد از ۰ تا ۲۵۵ است. بعد از ۲۵۵ دوباره از ۰ شروع می‌شود: ۲۰۰ + ۱۰۰ می‌شود ۴۴.', '‏n / 10 دهگان و n % 10 رقم آخر است.']),
        demo: M('uint8_t n = PINB;', 'PORTB = n + 100;', 'PORTB = n / 10;', 'PORTB = n % 10;'), starter: M('uint8_t s = PINB;'), solution: M('uint8_t s = PINB;', 'PORTB = s / 60;', 'PORTB = s % 60;') } },
    { id: '5', title: L('Decide with if', 'تصمیم با if'), input: [4, 9],
      task: L('Read two numbers and show the larger one.', 'دو عدد بخوان و بزرگ‌تر را نشان بده.'), hint: L('if a > b ... else ...', 'اگر a > b بود یکی، وگرنه دیگری.'),
      tests: [T([4, 9], [9]), T([9, 4], [9]), T([7, 7], [7]), T([0, 255], [255])],
      py: { text: L(['if runs the indented lines only when the condition is true; else runs the other ones.', 'The 4 spaces at the start of a line matter. Compare with == != < > <= >=.'], ['‏if خط‌های تورفته را فقط وقتی شرط درست باشد اجرا می‌کند و else بقیهٔ حالت‌ها را.', 'چهار فاصلهٔ اول خط مهم است. مقایسه با == != < > <= >=.']),
        demo: lines('a = read()', 'b = read()', 'if a == b:', '    print(1)', 'else:', '    print(0)'), starter: lines('a = read()', 'b = read()', 'print(a)'), solution: lines('a = read()', 'b = read()', 'if a > b:', '    print(a)', 'else:', '    print(b)') },
      c: { text: L(['if runs the block between { } only when the condition in ( ) is true; else runs the other one.', 'Compare with == != < > <= >=. A single = stores a value, it does not compare.'], ['‏if بلوک بین { } را فقط وقتی شرط داخل ( ) درست باشد اجرا می‌کند و else حالت دیگر را.', 'مقایسه با == != < > <= >=. یک = تنها مقدار می‌گذارد و مقایسه نمی‌کند.']),
        demo: M('uint8_t a = PINB;', 'uint8_t b = PINB;', 'if (a == b) {', '  PORTB = 1;', '} else {', '  PORTB = 0;', '}'), starter: M('uint8_t a = PINB;', 'uint8_t b = PINB;', 'PORTB = a;'), solution: M('uint8_t a = PINB;', 'uint8_t b = PINB;', 'if (a > b) {', '  PORTB = a;', '} else {', '  PORTB = b;', '}') } },
    { id: '6', title: L('Repeat with while', 'تکرار با while'), input: [3],
      task: L('Read n and count down: n, n-1, ... 1. For n = 0 show nothing.', 'n را بخوان و وارونه بشمار: n و n-1 تا ۱. برای n = 0 چیزی نشان نده.'), hint: L('While n is larger than 0: show it, then take 1 away.', 'تا وقتی n از ۰ بزرگ‌تر است: نشانش بده و یکی کم کن.'),
      tests: [T([3], [3, 2, 1]), T([1], [1]), T([0], []), T([6], [6, 5, 4, 3, 2, 1])],
      py: { text: L(['while repeats the indented lines as long as the condition is true.', 'Something inside must change the condition, or the loop never ends.'], ['‏while خط‌های تورفته را تا وقتی شرط درست است تکرار می‌کند.', 'چیزی داخل حلقه باید شرط را تغییر بدهد، وگرنه حلقه تمام نمی‌شود.']),
        demo: lines('n = read()', 'i = 0', 'while i < n:', '    print(i)', '    i += 1'), starter: lines('n = read()'), solution: lines('n = read()', 'while n > 0:', '    print(n)', '    n -= 1') },
      c: { text: L(['while repeats the block as long as the condition is true.', 'Something inside must change the condition, or the loop never ends. i++ adds 1 and i-- takes 1 away.'], ['‏while بلوک را تا وقتی شرط درست است تکرار می‌کند.', 'چیزی داخل حلقه باید شرط را تغییر بدهد، وگرنه حلقه تمام نمی‌شود. ‏i++ یکی اضافه و i-- یکی کم می‌کند.']),
        demo: M('uint8_t n = PINB;', 'uint8_t i = 0;', 'while (i < n) {', '  PORTB = i;', '  i++;', '}'), starter: M('uint8_t n = PINB;'), solution: M('uint8_t n = PINB;', 'while (n > 0) {', '  PORTB = n;', '  n--;', '}') } },
    { id: '7', title: L('Count with for', 'شمردن با for'), input: [4],
      task: L('Read n (up to 22) and show 1 + 2 + ... + n.', 'n را بخوان (حداکثر ۲۲) و حاصل ۱ + ۲ + ... + n را نشان بده.'), hint: L('Start a total at 0 and add each number to it.', 'یک جمع‌کل با ۰ شروع کن و هر عدد را به آن اضافه کن.'),
      tests: [T([4], [10]), T([1], [1]), T([0], [0]), T([22], [253])],
      py: { text: L(['for i in range(a, b) runs once for each i from a up to b - 1.', 'range(5) means 0, 1, 2, 3, 4.'], ['‏for i in range(a, b)‎ برای هر i از a تا b - 1 یک بار اجرا می‌شود.', '‏range(5)‎ یعنی ۰، ۱، ۲، ۳، ۴.']),
        demo: lines('n = read()', 'for i in range(n):', '    print(i * i)'), starter: lines('n = read()', 'total = 0', 'print(total)'), solution: lines('n = read()', 'total = 0', 'for i in range(1, n + 1):', '    total += i', 'print(total)') },
      c: { text: L(['for (start; condition; step) puts the three parts of a counting loop on one line.', 'for (uint8_t i = 0; i < 5; i++) runs with i = 0, 1, 2, 3, 4.'], ['‏for (شروع; شرط; گام)‎ سه بخشِ حلقهٔ شمارشی را در یک خط می‌آورد.', '‏for (uint8_t i = 0; i < 5; i++)‎ با i برابر ۰، ۱، ۲، ۳، ۴ اجرا می‌شود.']),
        demo: M('uint8_t n = PINB;', 'for (uint8_t i = 0; i < n; i++) {', '  PORTB = i * i;', '}'), starter: M('uint8_t n = PINB;', 'uint8_t total = 0;', 'PORTB = total;'), solution: M('uint8_t n = PINB;', 'uint8_t total = 0;', 'for (uint8_t i = 1; i <= n; i++) {', '  total += i;', '}', 'PORTB = total;') } },
    { id: '8', title: L('Lists', 'آرایه (فهرست)'), input: [5, 6, 7, 8],
      task: L('Read four numbers and show them backwards.', 'چهار عدد بخوان و برعکس نشان‌شان بده.'), hint: L('Store all four first, then go from index 3 down to 0.', 'اول هر چهار تا را ذخیره کن، بعد از خانهٔ ۳ تا ۰ برگرد.'),
      tests: [T([5, 6, 7, 8], [8, 7, 6, 5]), T([1, 2, 3, 4], [4, 3, 2, 1]), T([9, 0, 9, 1], [1, 9, 0, 9])],
      py: { text: L(['a = [0] * 4 makes four boxes: a[0], a[1], a[2], a[3]. Counting starts at 0.', 'The number in [ ] can be a variable, so a loop can visit every box.'], ['‏a = [0] * 4 چهار خانه می‌سازد: a[0]‎ تا a[3]‎. شمارش از ۰ است.', 'عدد داخل [ ] می‌تواند متغیر باشد، پس یک حلقه همهٔ خانه‌ها را سر می‌زند.']),
        demo: lines('a = [3, 1, 4]', 'for i in range(len(a)):', '    print(a[i] * 2)'), starter: lines('a = [0] * 4', 'for i in range(4):', '    a[i] = read()'), solution: lines('a = [0] * 4', 'for i in range(4):', '    a[i] = read()', 'for i in range(4):', '    print(a[3 - i])') },
      c: { text: L(['uint8_t a[4]; makes four boxes: a[0], a[1], a[2], a[3]. Counting starts at 0.', 'The number in [ ] can be a variable, so a loop can visit every box.'], ['‏uint8_t a[4];‎ چهار خانه می‌سازد: a[0]‎ تا a[3]‎. شمارش از ۰ است.', 'عدد داخل [ ] می‌تواند متغیر باشد، پس یک حلقه همهٔ خانه‌ها را سر می‌زند.']),
        demo: M('uint8_t a[3] = {3, 1, 4};', 'for (uint8_t i = 0; i < 3; i++) {', '  PORTB = a[i] * 2;', '}'), starter: M('uint8_t a[4];', 'for (uint8_t i = 0; i < 4; i++) {', '  a[i] = PINB;', '}'), solution: M('uint8_t a[4];', 'for (uint8_t i = 0; i < 4; i++) {', '  a[i] = PINB;', '}', 'for (uint8_t i = 0; i < 4; i++) {', '  PORTB = a[3 - i];', '}') } },
    { id: '9', title: L('Your own function', 'تابعِ خودت'), input: [3, 5],
      task: L('Write a function that gives x * x + 1. Read two numbers and show the result for each.', 'تابعی بنویس که x * x + 1 را بدهد. دو عدد بخوان و نتیجهٔ هر کدام را نشان بده.'), hint: L('The function returns the value; the main program prints it.', 'تابع مقدار را برمی‌گرداند و برنامهٔ اصلی نشانش می‌دهد.'),
      tests: [T([3, 5], [10, 26]), T([0, 1], [1, 2]), T([15, 10], [226, 101])],
      py: { text: L(['def name(x): makes a function: a small program with a name. return gives its answer back.', 'Write it once, use it as often as you like.'], ['‏def name(x):‎ تابع می‌سازد: برنامه‌ای کوچک با اسم. ‏return جوابش را برمی‌گرداند.', 'یک بار می‌نویسی و هر چند بار خواستی استفاده می‌کنی.']),
        demo: lines('def double(x):', '    return x + x', '', 'print(double(read()))', 'print(double(read()))'), starter: lines('def f(x):', '    return x', '', 'print(f(read()))'), solution: lines('def f(x):', '    return x * x + 1', '', 'print(f(read()))', 'print(f(read()))') },
      c: { text: L(['uint8_t name(uint8_t x) { } makes a function: a small program with a name. return gives its answer back.', 'Write it above main(), then use it as often as you like.'], ['‏uint8_t name(uint8_t x) { }‎ تابع می‌سازد: برنامه‌ای کوچک با اسم. ‏return جوابش را برمی‌گرداند.', 'بالای main()‎ بنویسش و هر چند بار خواستی استفاده کن.']),
        demo: 'uint8_t twice(uint8_t x) {\n  return x + x;\n}\n' + M('PORTB = twice(PINB);', 'PORTB = twice(PINB);'), starter: 'uint8_t f(uint8_t x) {\n  return x;\n}\n' + M('PORTB = f(PINB);'), solution: 'uint8_t f(uint8_t x) {\n  return x * x + 1;\n}\n' + M('PORTB = f(PINB);', 'PORTB = f(PINB);') } },
    { id: 'R1', race: true, title: L('Race 1: how many are even?', 'مسابقه ۱: چند تا زوج‌اند؟'), input: [3, 2, 3, 4],
      task: L('The first input is n (1 to 8), then n numbers follow. Show how many of them are even.', 'ورودی اول n (۱ تا ۸) است و بعدش n عدد می‌آید. بگو چند تایشان زوج‌اند.'), hint: L('x % 2 is 0 for an even x.', 'برای x زوج، x % 2 صفر است.'),
      tests: [T([3, 2, 3, 4], [2]), T([1, 7], [0]), T([5, 0, 0, 1, 9, 8], [3]), T([4, 10, 20, 30, 40], [4])],
      py: { text: L(['Solve it, then make it shorter: a smaller program on the chip earns more stars.'], ['اول حل کن، بعد کوتاهش کن: برنامهٔ کوچک‌تر روی تراشه ستارهٔ بیشتر دارد.']), starter: lines('n = read()'), solution: lines('n = read()', 'c = 0', 'for i in range(n):', '    if read() % 2 == 0:', '        c += 1', 'print(c)') },
      c: { text: L(['Solve it, then make it shorter: a smaller program on the chip earns more stars.'], ['اول حل کن، بعد کوتاهش کن: برنامهٔ کوچک‌تر روی تراشه ستارهٔ بیشتر دارد.']), starter: M('uint8_t n = PINB;'), solution: M('uint8_t n = PINB;', 'uint8_t c = 0;', 'for (; n > 0; n--) {', '  if (PINB % 2 == 0) c++;', '}', 'PORTB = c;') } },
    { id: 'R2', race: true, title: L('Race 2: the largest of many', 'مسابقه ۲: بزرگ‌ترینِ چند عدد'), input: [4, 9, 2, 0],
      task: L('The input is a list of numbers that ends with 0. Show the largest one.', 'ورودی فهرستی از عددهاست که با ۰ تمام می‌شود. بزرگ‌ترین عدد را نشان بده.'), hint: L('Remember only the best so far.', 'فقط بهترینِ تا حالا را نگه دار.'),
      tests: [T([4, 9, 2, 0], [9]), T([200, 7, 0], [200]), T([1, 0], [1]), T([5, 6, 7, 8, 0], [8])],
      py: { text: L(['You do not know how many numbers there are. break leaves a loop; while True repeats until then.'], ['نمی‌دانی چند عدد می‌آید. ‏break از حلقه بیرون می‌رود و while True تا آن لحظه تکرار می‌کند.']), starter: lines('best = 0', 'x = read()'), solution: lines('best = 0', 'x = read()', 'while x:', '    best = max(best, x)', '    x = read()', 'print(best)') },
      c: { text: L(['You do not know how many numbers there are. Keep reading while the number is not 0.'], ['نمی‌دانی چند عدد می‌آید. تا وقتی عدد ۰ نیست بخوان.']), starter: M('uint8_t best = 0;', 'uint8_t x = PINB;'), solution: M('uint8_t best = 0;', 'uint8_t x = PINB;', 'while (x) {', '  if (x > best) best = x;', '  x = PINB;', '}', 'PORTB = best;') } }
  ];
  var LANGS = ['py', 'c'];
  function lessons(lang) {
    return LESSONS.map(function (l) {
      var v = l[lang];
      return { id: (lang === 'py' ? 'PY' : 'CC') + l.id, race: !!l.race, title: l.title, text: v.text, task: l.task, hint: l.hint, input: l.input, tests: l.tests, demo: v.demo || null, starter: v.starter, solution: v.solution };
    });
  }
  function front(lang) { return lang === 'c' ? Cc : Py; }
  // source -> AVR program. Errors carry the line of the source the learner wrote.
  function compile(lang, src, uiLang) {
    var F = front(lang), c = F.compile(src, 'avr');
    if (!c.ok) return { ok: false, errors: c.errors.map(function (e) { return { line: e.line, en: F.describe(e, uiLang || 'en') }; }) };
    var a = AVR.assemble(c.asm);
    if (!a.ok) return { ok: false, errors: a.errors.map(function (e) { return { line: 0, en: e.en || String(e) }; }) };
    // the compiler writes "; 12: source" above each statement: map that to the program address where it begins
    var rows = c.asm.split('\n'), starts = {}, at = 0, pending = 0;
    var byRow = {}, cond = {}; a.listing.forEach(function (x) { if (x.words.length) byRow[x.line] = x.addr; });
    for (at = 0; at < rows.length; at++) {
      var m = /^\s*; (\d+):/.exec(rows[at]); if (m) { pending = +m[1]; continue; }
      // a loop's condition sits after its body: give it the line of the loop again
      var j = /^\s*rjmp (__c\d+)\b/.exec(rows[at]); if (j && pending) cond[j[1]] = pending;
      var lab = /^(__c\d+):/.exec(rows[at]); if (lab && cond[lab[1]]) { pending = cond[lab[1]]; continue; }
      if (pending && byRow[at + 1] !== undefined) { starts[byRow[at + 1]] = pending; pending = 0; }
    }
    return { ok: true, flash: a.flash, size: a.size, asm: c.asm, info: c.info, starts: starts };
  }
  // starts at the first statement (register setup before it is the compiler's own business)
  function machine(prog, input) {
    var m = new AVR.Machine(prog.flash, { input: input });
    for (var n = 0; n < 2000 && !m.halted && !m.error && !prog.starts[m.pc]; n++) m.step();
    return m;
  }
  // the source line that will run next (0 before the first statement)
  function lineAt(prog, m) { return prog.starts[m.pc] || 0; }
  // run to the start of the next statement: a different line, or the same one reached by looping back
  function step(prog, m) {
    var n = 0, line = lineAt(prog, m), from = m.pc;
    while (!m.halted && !m.error && n++ < 4000) {
      var pc = m.pc; m.step();
      var next = prog.starts[m.pc];
      if (next && (next !== line || m.pc <= from || m.pc < pc)) break;
    }
  }
  // variables as the learner named them
  function vars(prog, m) {
    return prog.info.vars.filter(function (v) { return v.name.slice(0, 2) !== '__'; }).map(function (v) {
      var at = String(v.where), a = at.charAt(0) === 'r' ? +at.slice(1) : parseInt(at, 16), values = [];
      for (var i = 0; i < v.size && i < 16; i++) values.push(m.mem[a + i]);
      return { name: v.name, fn: v.fn === 'main' ? null : v.fn, array: v.kind !== 'scalar', values: values };
    });
  }
  function judge(lang, lesson, src, uiLang) {
    var p = compile(lang, src, uiLang);
    if (!p.ok) return { stage: 'compile', errors: p.errors, solved: false, stars: 0 };
    var tests = lesson.tests.map(function (t) {
      var m = machine(p, t.in); m.run(100000);
      var halted = m.halted && !m.error, got = m.out.map(function (o) { return o.v; }), ok = halted && got.join(',') === t.out.join(',');
      return { in: t.in, want: t.out, got: got.slice(0, 12), ok: ok, why: ok ? '' : m.error ? m.error : !m.halted ? 'loop' : 'out' };
    });
    var solved = tests.every(function (t) { return t.ok; }), par = 0;
    if (lesson.race) par = compile(lang, lesson.solution).size;
    var stars = !solved ? 0 : !lesson.race || p.size <= par ? 3 : p.size <= Math.ceil(par * 1.25) ? 2 : 1;
    return { stage: 'run', tests: tests, solved: solved, stars: stars, size: p.size, par: par };
  }
  var WORDS = { py: ['print', 'read', 'if', 'else', 'elif', 'while', 'for', 'in', 'range', 'def', 'return', 'break', 'len', 'max', 'min', 'True'], c: ['uint8_t', 'PORTB', 'PINB', 'void', 'main', 'if', 'else', 'while', 'for', 'return', 'break'] };
  var api = { LANGS: LANGS, lessons: lessons, compile: compile, machine: machine, lineAt: lineAt, step: step, vars: vars, judge: judge, WORDS: WORDS };
  if (node) module.exports = api; else root.CodeSchool = api;
})(this);
