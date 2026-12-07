import type { ReservationStatus } from '../dashboard/model'

export const CUSTOMER_BOOKINGS_KEY = 'reservacariri.customer-bookings.v1'

export const MENU_CATEGORIES = [
  'Entradas',
  'Pratos principais',
  'Porções',
  'Bebidas',
  'Drinks',
  'Sobremesas',
  'Outros',
] as const

export type MenuCategory = typeof MENU_CATEGORIES[number]

export interface DemoMenuItem {
  name: string
  description: string
  price: number
}

export interface LiveMusic {
  artist: string
  style: string
}

export interface DemoReview {
  author: string
  rating: number
  text: string
}

export interface DemoRestaurant {
  id: string
  name: string
  category: string
  address: string
  city: string
  capacity: number
  openingTime: string
  closingTime: string
  description: string
  image: string
  tags: string[]
  reviews: DemoReview[]
  music: Partial<Record<number, LiveMusic>>
  menu: Record<MenuCategory, DemoMenuItem[]>
}

export interface CustomerBooking {
  id: string
  restaurantId: string
  customerId: string
  customerName: string
  email: string
  phone: string
  date: string
  time: string
  people: number
  status: ReservationStatus
}

const item = (name: string, description: string, price: number): DemoMenuItem => ({ name, description, price })

function menu(
  starters: DemoMenuItem[],
  mains: DemoMenuItem[],
  portions: DemoMenuItem[],
  drinks: DemoMenuItem[],
  cocktails: DemoMenuItem[],
  desserts: DemoMenuItem[] = [],
): Record<MenuCategory, DemoMenuItem[]> {
  return {
    'Entradas': starters,
    'Pratos principais': mains,
    'Porções': portions,
    'Bebidas': drinks,
    'Drinks': cocktails,
    'Sobremesas': desserts,
    'Outros': [],
  }
}

function regionalMenu(special: DemoMenuItem): Record<MenuCategory, DemoMenuItem[]> {
  return menu(
    [
      item('Caldinho de feijão verde', 'Com nata e cheiro-verde.', 18.9),
      item('Queijo coalho na brasa', 'Mel de engenho e castanha de caju.', 24),
      item('Cuscuz com nata', 'Cuscuz de milho feito na hora.', 18),
    ],
    [
      special,
      item('Baião de dois', 'Feijão-de-corda, queijo coalho e carne de sol.', 48.9),
      item('Carne de sol na manteiga', 'Acompanha macaxeira e farofa da casa.', 62.9),
    ],
    [
      item('Macaxeira frita', 'Porção crocante com molho da casa.', 26.9),
      item('Linguiça artesanal', 'Na chapa com cebola roxa.', 34.9),
      item('Panelinha de queijo coalho', 'Dourado na brasa para compartilhar.', 29.9),
    ],
    [
      item('Cajuína gelada', 'Tradicional bebida de caju do Nordeste.', 10),
      item('Suco de cajá', 'Polpa natural, feito na hora.', 12.9),
      item('Suco de graviola', 'Polpa natural, feito na hora.', 12),
    ],
    [
      item('Caju amigo', 'Cachaça artesanal, caju e limão.', 28.9),
      item('Caipirinha de rapadura', 'Cachaça, limão e rapadura da região.', 26),
      item('Serra dourada', 'Cachaça, limão e mel de engenho.', 27),
    ],
  )
}

function brazilianMenu(special: DemoMenuItem): Record<MenuCategory, DemoMenuItem[]> {
  return menu(
    [
      item('Bolinho de macaxeira', 'Recheado com queijo coalho.', 22),
      item('Dadinho de tapioca', 'Geleia artesanal levemente picante.', 25),
      item('Caldo do dia', 'Receita caseira com cheiro-verde.', 17),
    ],
    [
      special,
      item('Carne de panela', 'Cozida lentamente com legumes e arroz.', 54),
      item('Baião cremoso', 'Feijão-de-corda, queijo coalho e nata.', 46),
    ],
    [
      item('Torresmo crocante', 'Pururuca sequinha com limão.', 28),
      item('Carne de sol acebolada', 'Macaxeira cozida e farofa crocante.', 46),
      item('Batata rústica', 'Com páprica e molho de alho.', 25),
    ],
    [
      item('Cajuína gelada', 'Tradicional bebida de caju do Nordeste.', 10),
      item('Limonada da casa', 'Limão espremido na hora.', 11),
      item('Suco de umbu', 'Polpa natural da região.', 12),
    ],
    [
      item('Serra dourada', 'Cachaça, limão e mel de engenho.', 27),
      item('Caipirinha de caju', 'Cachaça artesanal e caju fresco.', 28),
      item('Rabo de galo da casa', 'Cachaça, vermute e toque cítrico.', 29),
    ],
  )
}

function bistroMenu(): Record<MenuCategory, DemoMenuItem[]> {
  return menu(
    [
      item('Bruschetta de queijo coalho', 'Tomate confitado e manjericão fresco.', 32),
      item('Tartar de tomate', 'Tomates da estação, crocante de tapioca.', 34),
      item('Croqueta de carne de sol', 'Aioli de coentro e limão.', 29),
    ],
    [
      item('Risoto do Cariri', 'Abóbora, queijo coalho e castanha de caju.', 62),
      item('Peixe na manteiga de ervas', 'Purê de macaxeira e legumes tostados.', 72),
      item('Nhoque de jerimum', 'Molho de queijo curado e sálvia.', 58),
    ],
    [
      item('Dadinho de tapioca', 'Geleia artesanal de pimenta.', 30),
      item('Batatas trufadas', 'Parmesão e ervas frescas.', 36),
      item('Pão de fermentação natural', 'Manteiga de ervas da casa.', 24),
    ],
    [
      item('Limonada de rapadura', 'Limão, rapadura e água com gás.', 14),
      item('Soda de cajá', 'Cajá, limão e água com gás.', 16),
      item('Chá gelado da estação', 'Infusão natural com frutas.', 13),
    ],
    [
      item('Ipê spritz', 'Espumante, cajá e toque de alecrim.', 34),
      item('Cariri sour', 'Cachaça, limão e espuma de rapadura.', 32),
      item('Negroni da casa', 'Gin, vermute e bitter artesanal.', 36),
    ],
  )
}

function italianMenu(): Record<MenuCategory, DemoMenuItem[]> {
  return menu(
    [
      item('Bruschetta caprese', 'Tomate, muçarela de búfala e manjericão.', 29),
      item('Arancini de queijo', 'Bolinho de risoto com molho pomodoro.', 32),
      item('Focaccia da Nonna', 'Azeite, alecrim e flor de sal.', 22),
    ],
    [
      item('Lasagna à bolonhesa', 'Massa fresca, molho lento e parmesão.', 58),
      item('Fettuccine ao funghi', 'Cogumelos, creme leve e parmesão.', 64),
      item('Ravioli de abóbora', 'Manteiga de sálvia e castanha.', 62),
    ],
    [
      item('Polenta frita', 'Parmesão ralado e molho da casa.', 28),
      item('Pão de alho italiano', 'Focaccia tostada com ervas.', 24),
      item('Antepasto da Nonna', 'Legumes marinados e pão artesanal.', 34),
    ],
    [
      item('Limonata italiana', 'Limão siciliano e água com gás.', 15),
      item('Chá gelado de pêssego', 'Infusão da casa, servido gelado.', 13),
      item('Suco de uva integral', 'Uvas selecionadas, sem açúcar.', 14),
    ],
    [
      item('Bellini da casa', 'Espumante e pêssego.', 32),
      item('Negroni italiano', 'Gin, vermute rosso e bitter.', 36),
      item('Limoncello spritz', 'Limoncello, espumante e soda.', 34),
    ],
  )
}

function barbecueMenu(): Record<MenuCategory, DemoMenuItem[]> {
  return menu(
    [
      item('Pão de alho da brasa', 'Recheado com queijo e ervas.', 18),
      item('Linguiça artesanal', 'Assada no carvão, acompanha vinagrete.', 28),
      item('Provoleta', 'Queijo provolone derretido com orégano.', 32),
    ],
    [
      item('Costela fogo de chão', 'Assada lentamente, com acompanhamentos.', 78),
      item('Picanha na brasa', 'Corte alto com farofa e vinagrete.', 86),
      item('Fraldinha da casa', 'Na brasa com arroz biro-biro.', 69),
    ],
    [
      item('Fritas com páprica', 'Porção crocante para compartilhar.', 28),
      item('Mandioca na manteiga', 'Dourada na chapa com cheiro-verde.', 26),
      item('Farofa de ovos', 'Farinha crocante, ovos e cebola.', 22),
    ],
    [
      item('Limonada da casa', 'Limão espremido na hora.', 12),
      item('Suco de abacaxi e hortelã', 'Polpa natural, sem açúcar.', 14),
      item('Refrigerante artesanal', 'Sabores regionais, consulte opções.', 12),
    ],
    [
      item('Caipirinha clássica', 'Cachaça, limão e açúcar.', 27),
      item('Moscow mule', 'Vodka, limão e espuma de gengibre.', 34),
      item('Brasa tropical', 'Cachaça, abacaxi e hortelã.', 29),
    ],
  )
}

function vegetarianMenu(): Record<MenuCategory, DemoMenuItem[]> {
  return menu(
    [
      item('Homus de feijão-fradinho', 'Pasta cremosa com pão da casa.', 26),
      item('Ceviche de banana-da-terra', 'Limão, cebola roxa e coentro.', 29),
      item('Bolinho de jerimum', 'Com molho de iogurte e ervas.', 24),
    ],
    [
      item('Moqueca de banana-da-terra', 'Leite de coco, arroz e farofa.', 54),
      item('Risoto de cogumelos', 'Arroz arbóreo e queijo curado.', 59),
      item('Bowl do sertão', 'Quinoa, legumes assados e molho de castanha.', 48),
    ],
    [
      item('Legumes na brasa', 'Abobrinha, cenoura e queijo coalho.', 30),
      item('Batata-doce rústica', 'Assada com alecrim e páprica.', 25),
      item('Mix de folhas e castanhas', 'Molho cítrico da casa.', 27),
    ],
    [
      item('Suco verde', 'Couve, abacaxi, limão e hortelã.', 14),
      item('Soda de frutas vermelhas', 'Frutas frescas e água com gás.', 16),
      item('Chá gelado de hibisco', 'Infusão natural com laranja.', 13),
    ],
    [
      item('Caipirinha de caju', 'Cachaça, caju fresco e limão.', 28),
      item('Mojito de umbu', 'Rum, umbu, hortelã e limão.', 32),
      item('Jardim cítrico', 'Gin, limão e xarope de capim-santo.', 34),
    ],
  )
}

function japaneseMenu(): Record<MenuCategory, DemoMenuItem[]> {
  return menu(
    [
      item('Sunomono', 'Pepino japonês, gergelim e molho agridoce.', 22),
      item('Ceviche oriental', 'Peixe branco, cítricos e ponzu.', 38),
      item('Guioza', 'Pastéis grelhados recheados com legumes.', 32),
    ],
    [
      item('Combinado Lua Nova', 'Seleção de sushis e sashimis da casa.', 72),
      item('Yakisoba de legumes', 'Macarrão oriental, legumes e shoyu.', 48),
      item('Temaki de salmão', 'Salmão, arroz e cebolinha.', 36),
    ],
    [
      item('Harumaki de legumes', 'Rolinho crocante com molho agridoce.', 26),
      item('Edamame', 'Soja japonesa com flor de sal.', 24),
      item('Shimeji na manteiga', 'Cogumelos salteados com cebolinha.', 34),
    ],
    [
      item('Chá verde gelado', 'Infusão japonesa levemente cítrica.', 12),
      item('Soda de lichia', 'Lichia, limão e água com gás.', 16),
      item('Suco de melancia', 'Natural, servido bem gelado.', 13),
    ],
    [
      item('Sake-tônica', 'Saquê, tônica e toque de limão.', 32),
      item('Yuzu spritz', 'Saquê, cítrico e água com gás.', 34),
      item('Nikkei mule', 'Saquê, gengibre e limão.', 33),
    ],
  )
}

function cafeMenu(): Record<MenuCategory, DemoMenuItem[]> {
  return menu(
    [
      item('Pão de queijo artesanal', 'Assado na hora, com queijo curado.', 12),
      item('Tapioca de queijo coalho', 'Goma hidratada e queijo na chapa.', 18),
      item('Bolo de milho cremoso', 'Receita da casa com coco.', 14),
    ],
    [
      item('Cuscuz completo', 'Ovo, queijo coalho e manteiga da terra.', 28),
      item('Sanduíche da Estação', 'Pão artesanal, queijo e tomate confitado.', 32),
      item('Quiche de legumes', 'Massa amanteigada com salada fresca.', 30),
    ],
    [
      item('Tábua de queijos regionais', 'Queijos, mel e torradas artesanais.', 38),
      item('Misto quente da casa', 'Pão de fermentação natural e queijo.', 24),
      item('Cookies de castanha', 'Porção com três unidades.', 18),
    ],
    [
      item('Café coado especial', 'Grãos selecionados da região.', 12),
      item('Latte gelado', 'Café espresso, leite e gelo.', 18),
      item('Chocolate quente', 'Cacau, leite e toque de canela.', 19),
    ],
    [
      item('Espresso tônica', 'Espresso duplo, tônica e laranja.', 22),
      item('Cariri fizz', 'Caju, limão e água com gás.', 20),
      item('Cold brew cítrico', 'Café extraído a frio com laranja.', 19),
    ],
  )
}

export const DEMO_RESTAURANTS: DemoRestaurant[] = [
  {
    id: 'mesa-arte',
    name: 'Mesa & Arte',
    category: 'Regional',
    address: 'Rua São Pedro, 120, Centro',
    city: 'Juazeiro do Norte',
    capacity: 40,
    openingTime: '12:00',
    closingTime: '23:00',
    description: 'Sabores do Cariri em um ambiente acolhedor, com arte e ingredientes da região.',
    image: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1400&q=85',
    tags: ['Espaço instagramável', 'Perfeito para primeiro encontro', 'Bom para famílias'],
    reviews: [
      { author: 'Amanda R.', rating: 5, text: 'Ambiente lindo e comida regional muito bem feita. O baião foi o ponto alto.' },
      { author: 'Rafael M.', rating: 4, text: 'Atendimento atencioso e um ótimo lugar para jantar sem pressa.' },
    ],
    music: {
      0: { artist: 'Samba de Mesa', style: 'Samba e MPB' },
      5: { artist: 'Trio Raízes do Cariri', style: 'Forró pé de serra' },
      6: { artist: 'João do Acordeon', style: 'Forró tradicional' },
    },
    menu: regionalMenu(item('Escondidinho de carne de sol', 'Purê de macaxeira gratinado com queijo coalho.', 52.9)),
  },
  {
    id: 'tempero-cariri',
    name: 'Tempero do Cariri',
    category: 'Regional',
    address: 'Rua São Pedro, 120, Centro',
    city: 'Juazeiro do Norte',
    capacity: 40,
    openingTime: '11:30',
    closingTime: '23:00',
    description: 'Cozinha sertaneja feita sem pressa, com receitas de família e ingredientes locais.',
    image: 'https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&w=1400&q=85',
    tags: ['Receitas da região', 'Bom para famílias', 'Costuma passar jogos de futebol'],
    reviews: [
      { author: 'Lívia S.', rating: 5, text: 'Comida com gosto de casa e porções generosas. Voltaria com a família.' },
      { author: 'Diego F.', rating: 4, text: 'Ambiente descontraído e ótimo para assistir ao jogo com os amigos.' },
    ],
    music: {
      5: { artist: 'Trio Mandacaru', style: 'Forró pé de serra' },
      6: { artist: 'Vozes do Sertão', style: 'Xote e baião' },
    },
    menu: regionalMenu(item('Baião de carne de sol', 'Feijão-de-corda, arroz e queijo coalho.', 49)),
  },
  {
    id: 'panelinha-serra',
    name: 'Panelinha da Serra',
    category: 'Brasileira',
    address: 'Avenida Padre Cícero, 850, Salesianos',
    city: 'Juazeiro do Norte',
    capacity: 55,
    openingTime: '12:00',
    closingTime: '23:00',
    description: 'Comida afetiva, receitas generosas e aquele clima gostoso de almoço em família.',
    image: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1400&q=85',
    tags: ['Comida afetiva', 'Bom para famílias', 'Almoço em grupo'],
    reviews: [
      { author: 'Marcos P.', rating: 5, text: 'Almoço caprichado, atendimento carinhoso e espaço confortável para crianças.' },
      { author: 'Joana C.', rating: 5, text: 'A galinha caipira é deliciosa. Boa opção para reunir todo mundo.' },
    ],
    music: {
      0: { artist: 'Duo Roda de Choro', style: 'Choro e música brasileira' },
      5: { artist: 'Trio Pé de Serra', style: 'Forró pé de serra' },
    },
    menu: brazilianMenu(item('Galinha caipira', 'Cozida lentamente, com pirão e arroz.', 58)),
  },
  {
    id: 'bistro-ipe',
    name: 'Bistrô Ipê Amarelo',
    category: 'Contemporânea',
    address: 'Rua das Flores, 45, Lagoa Seca',
    city: 'Juazeiro do Norte',
    capacity: 28,
    openingTime: '18:00',
    closingTime: '23:00',
    description: 'Cozinha contemporânea com ingredientes locais, luz acolhedora e mesas ao ar livre.',
    image: 'https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=1400&q=85',
    tags: ['Espaço instagramável', 'Happy hour', 'Perfeito para primeiro encontro'],
    reviews: [
      { author: 'Juliana L.', rating: 5, text: 'Lugar lindo para um encontro. O risoto e a música deixaram a noite especial.' },
      { author: 'Felipe G.', rating: 4, text: 'Drinks bem feitos e ambiente gostoso para começar o happy hour.' },
    ],
    music: {
      4: { artist: 'Duo Ipê', style: 'MPB acústica' },
      5: { artist: 'Jazz no Ipê', style: 'Jazz e bossa nova' },
    },
    menu: bistroMenu(),
  },
  {
    id: 'cantinho-baiao',
    name: 'Cantinho do Baião',
    category: 'Regional',
    address: 'Rua do Cruzeiro, 210, Centro',
    city: 'Crato',
    capacity: 65,
    openingTime: '11:00',
    closingTime: '22:00',
    description: 'Baião bem servido, porções para dividir e música boa no coração do Crato.',
    image: 'https://images.unsplash.com/photo-1552566626-52f8b828add9?auto=format&fit=crop&w=1400&q=85',
    tags: ['Porções para compartilhar', 'Costuma passar jogos de futebol', 'Happy hour'],
    reviews: [
      { author: 'Renata B.', rating: 5, text: 'Baião muito bem servido e ótimo clima para ver futebol com os amigos.' },
      { author: 'Caio N.', rating: 4, text: 'Boa comida regional e porções que dão para dividir.' },
    ],
    music: {
      6: { artist: 'Forró do Mercado', style: 'Forró tradicional' },
    },
    menu: regionalMenu(item('Baião do sertão', 'Baião cremoso com carne de sol e queijo.', 52)),
  },
  {
    id: 'massas-nonna',
    name: 'Massas da Nonna',
    category: 'Italiana',
    address: 'Avenida Perimetral, 340, Pimenta',
    city: 'Crato',
    capacity: 36,
    openingTime: '18:00',
    closingTime: '23:00',
    description: 'Massas frescas, molhos feitos na casa e receitas italianas com um toque do Cariri.',
    image: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1400&q=85',
    tags: ['Massas artesanais', 'Jantar romântico', 'Perfeito para primeiro encontro'],
    reviews: [
      { author: 'Lívia T.', rating: 5, text: 'Massa fresca deliciosa e um ambiente ótimo para jantar a dois.' },
      { author: 'Bruno A.', rating: 5, text: 'A lasanha estava excelente. Atendimento cuidadoso e clima intimista.' },
    ],
    music: {
      4: { artist: 'Duo Bella Notte', style: 'Jazz italiano' },
      6: { artist: 'Serenata da Nonna', style: 'Clássicos italianos' },
    },
    menu: italianMenu(),
  },
  {
    id: 'quintal-praca',
    name: 'Quintal da Praça',
    category: 'Brasileira',
    address: 'Rua Miguel Lima Verde, 70, Centro',
    city: 'Barbalha',
    capacity: 42,
    openingTime: '11:30',
    closingTime: '23:00',
    description: 'Comida brasileira de quintal, mesas ao ar livre e clima descontraído para reunir amigos.',
    image: 'https://images.unsplash.com/photo-1550966871-3ed3cdb5ed0c?auto=format&fit=crop&w=1400&q=85',
    tags: ['Quintal ao ar livre', 'Happy hour', 'Bom para famílias'],
    reviews: [
      { author: 'Beatriz D.', rating: 5, text: 'Adorei as mesas no quintal. Um lugar leve para conversar e comer bem.' },
      { author: 'Rafael V.', rating: 4, text: 'Boa música no fim de semana e espaço agradável para ir com amigos.' },
    ],
    music: {
      0: { artist: 'Roda do Quintal', style: 'Samba e pagode' },
      5: { artist: 'Acústico na Praça', style: 'MPB acústica' },
    },
    menu: brazilianMenu(item('Costelinha com baião', 'Costelinha assada, baião e vinagrete.', 56)),
  },
  {
    id: 'brasa-lenha',
    name: 'Brasa & Lenha',
    category: 'Churrascaria',
    address: 'Avenida Leão Sampaio, 1500, Triângulo',
    city: 'Juazeiro do Norte',
    capacity: 80,
    openingTime: '11:30',
    closingTime: '23:00',
    description: 'Cortes selecionados na brasa, acompanhamentos generosos e espaço para toda a turma.',
    image: 'https://images.unsplash.com/photo-1558030006-450675393462?auto=format&fit=crop&w=1400&q=85',
    tags: ['Carnes na brasa', 'Costuma passar jogos de futebol', 'Bom para grupos'],
    reviews: [
      { author: 'João E.', rating: 5, text: 'Carnes no ponto e espaço grande. Bom para juntar a turma no jogo.' },
      { author: 'Camila R.', rating: 4, text: 'Acompanhamentos gostosos e serviço rápido mesmo com a casa cheia.' },
    ],
    music: {
      5: { artist: 'Rota 116', style: 'Sertanejo acústico' },
      6: { artist: 'Trio Chama Viva', style: 'Forró e sertanejo' },
    },
    menu: barbecueMenu(),
  },
  {
    id: 'verde-prato',
    name: 'Verde no Prato',
    category: 'Vegetariana',
    address: 'Rua do Seminário, 95, Centro',
    city: 'Crato',
    capacity: 24,
    openingTime: '11:00',
    closingTime: '22:00',
    description: 'Receitas vegetarianas cheias de cor, produtos da estação e opções leves sem abrir mão do sabor.',
    image: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=1400&q=85',
    tags: ['100% vegetariano', 'Ambiente tranquilo', 'Perfeito para primeiro encontro'],
    reviews: [
      { author: 'Ana P.', rating: 5, text: 'Finalmente um cardápio vegetariano variado e cheio de sabor.' },
      { author: 'Tiago M.', rating: 5, text: 'Lugar calmo, pratos muito bem apresentados e ingredientes frescos.' },
    ],
    music: {
      3: { artist: 'Voz e Viola', style: 'MPB acústica' },
      5: { artist: 'Som no Jardim', style: 'Jazz leve' },
    },
    menu: vegetarianMenu(),
  },
  {
    id: 'sushi-lua-nova',
    name: 'Sushi Lua Nova',
    category: 'Japonesa',
    address: 'Rua Padre Cícero, 505, Centro',
    city: 'Barbalha',
    capacity: 32,
    openingTime: '18:00',
    closingTime: '23:00',
    description: 'Sushi preparado na hora, combinações autorais e ambiente intimista para uma noite especial.',
    image: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=1400&q=85',
    tags: ['Sushi feito na hora', 'Happy hour', 'Perfeito para primeiro encontro'],
    reviews: [
      { author: 'Isabela F.', rating: 5, text: 'Peças frescas e ambiente intimista. Ótimo para um encontro.' },
      { author: 'Pedro H.', rating: 4, text: 'Combinado variado e drinks diferentes. Voltarei para provar mais.' },
    ],
    music: {
      5: { artist: 'Lua Acústica', style: 'Bossa nova' },
      6: { artist: 'Kai Trio', style: 'Jazz contemporâneo' },
    },
    menu: japaneseMenu(),
  },
  {
    id: 'cafe-estacao',
    name: 'Café Estação Cariri',
    category: 'Cafeteria',
    address: 'Rua São Francisco, 180, Centro',
    city: 'Juazeiro do Norte',
    capacity: 20,
    openingTime: '08:00',
    closingTime: '20:00',
    description: 'Cafés especiais, quitutes regionais e um cantinho tranquilo para conversar ou trabalhar.',
    image: 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=1400&q=85',
    tags: ['Café especial', 'Bom para trabalhar', 'Bom para famílias'],
    reviews: [
      { author: 'Daniela O.', rating: 5, text: 'Café coado excelente e um cantinho tranquilo para trabalhar.' },
      { author: 'Gustavo T.', rating: 4, text: 'Adorei os quitutes regionais. Espaço acolhedor para uma pausa em família.' },
    ],
    music: {
      6: { artist: 'Voz e Violão na Estação', style: 'MPB acústica' },
      0: { artist: 'Som de Domingo', style: 'Bossa nova' },
    },
    menu: cafeMenu(),
  },
]

export function readCustomerBookings(): { bookings: CustomerBooking[]; warning: string | null } {
  try {
    const stored = localStorage.getItem(CUSTOMER_BOOKINGS_KEY)
    if (!stored) return { bookings: [], warning: null }

    const parsed: unknown = JSON.parse(stored)
    if (
      Array.isArray(parsed) &&
      parsed.every((booking) =>
        typeof booking === 'object' &&
        booking !== null &&
        'id' in booking &&
        typeof booking.id === 'string' &&
        'restaurantId' in booking &&
        typeof booking.restaurantId === 'string' &&
        'customerId' in booking &&
        typeof booking.customerId === 'string' &&
        'customerName' in booking &&
        typeof booking.customerName === 'string' &&
        'email' in booking &&
        typeof booking.email === 'string' &&
        'phone' in booking &&
        typeof booking.phone === 'string' &&
        'date' in booking &&
        typeof booking.date === 'string' &&
        'time' in booking &&
        typeof booking.time === 'string' &&
        'people' in booking &&
        typeof booking.people === 'number' &&
        'status' in booking &&
        (booking.status === 'confirmado' || booking.status === 'pendente' || booking.status === 'cancelado'),
      )
    ) {
      return { bookings: parsed as CustomerBooking[], warning: null }
    }

    return {
      bookings: [],
      warning: 'As reservas demonstrativas locais não puderam ser lidas. Uma nova lista foi iniciada.',
    }
  } catch (error) {
    console.error('Não foi possível carregar as reservas locais do cliente.', error)
    return {
      bookings: [],
      warning: 'O armazenamento local está indisponível. As alterações podem não persistir após fechar a página.',
    }
  }
}
