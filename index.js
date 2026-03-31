const { Sequelize, DataTypes, Op } = require('sequelize');
// --- CONNEXION ---
const sequelize = new Sequelize('mini_blog', 'root', '', {
    host: 'localhost',
    dialect: 'mysql',
    logging: false, // desactive l'affichage des requetes SQL
});
// --- MODELES ---
const User = sequelize.define('User', {
    nom: {
        type: DataTypes.STRING, allowNull: false, validate: {
            notEmpty: true, len:
                [2, 100]
        }
    },
    email: {
        type: DataTypes.STRING, allowNull: false, unique: true, validate: {
            isEmail:
                true
        }
    },
    age: { type: DataTypes.INTEGER, validate: { min: 0, max: 150 } },
});
const Post = sequelize.define('Post', {
    titre: { type: DataTypes.STRING, allowNull: false, validate: { notEmpty: true } },
    contenu: { type: DataTypes.TEXT },
});
const Comment = sequelize.define('Comment', {
    texte: { type: DataTypes.TEXT, allowNull: false, validate: { notEmpty: true } },
});
const Tag = sequelize.define('Tag', {
    label: { type: DataTypes.STRING, allowNull: false, unique: true },
});
// --- ASSOCIATIONS ---
User.hasMany(Post);
Post.belongsTo(User);
Post.hasMany(Comment);
Comment.belongsTo(Post);
User.hasMany(Comment);
Comment.belongsTo(User);
Post.belongsToMany(Tag, { through: 'PostTags' });
Tag.belongsToMany(Post, { through: 'PostTags' });
// --- PROGRAMME PRINCIPAL ---
async function main() {
    // Synchroniser (recreer les tables)
    await sequelize.sync({ force: true });
    console.log('Tables creees !');
    // Creer des utilisateurs
    const alice = await User.create({
        nom: 'Alice Dupont', email: 'alice@mail.com', age: 22
    });
    const bob = await User.create({ nom: 'Bob Martin', email: 'bob@mail.com', age: 25 });
    const clara = await User.create({
        nom: 'Clara Petit', email: 'clara@mail.com', age: 20
    });
    // Creer des posts
    const post1 = await alice.createPost({
        titre: 'Decouvrir Sequelize', contenu: 'Un ORM  genial...'
    });
    const post2 = await alice.createPost({
        titre: 'Node.js en 2024', contenu: 'Les nouveautes...'
    });
    const post3 = await bob.createPost({
        titre: 'Apprendre le SQL', contenu: 'Les bases...'
    });
    // Creer des commentaires
    await post1.createComment({ texte: 'Super article !', UserId: bob.id });
    await post1.createComment({ texte: 'Merci pour le partage', UserId: clara.id });
    await post2.createComment({ texte: 'Tres instructif', UserId: bob.id });
    // Creer des tags et les associer
    const jsTag = await Tag.create({ label: 'JavaScript' });
    const sqlTag = await Tag.create({ label: 'SQL' });
    const nodeTag = await Tag.create({ label: 'Node.js' });
    await post1.addTags([jsTag, nodeTag]);
    await post2.addTags([jsTag, nodeTag]);
    await post3.addTag(sqlTag);
    // --- REQUETES ---
    // 1. Lister les posts d'Alice avec ses commentaires
    console.log('\n--- Posts d\'Alice avec commentaires ---');
    const aliceAvecPosts = await User.findByPk(alice.id, {
        include: {
            model: Post,
            include: Comment,
        }
    });
    aliceAvecPosts.Posts.forEach(post => {
        console.log(` ${post.titre} (${post.Comments.length} commentaires)`);
    });
    // 2. Trouver les posts avec le tag "JavaScript"
    console.log('\n--- Posts avec tag JavaScript ---');
    const postsJS = await Post.findAll({
        include: {
            model: Tag,
            where: { label: 'JavaScript' },
        }
    });
    postsJS.forEach(p => console.log(` ${p.titre}`));
    // 3. Mettre a jour l'email de Bob
    await bob.update({ email: 'bob.martin@newmail.com' });
    console.log(`\nNouvel email de Bob : ${bob.email}`);
    // 4. Compter les posts par utilisateur
    console.log('\n--- Nombre de posts par utilisateur ---');
    const users = await User.findAll({
        include: Post,
    });
    users.forEach(u => {
        console.log(` ${u.nom} : ${u.Posts.length} posts`);
    });
    // 5. Fermer la connexion
    await sequelize.close();
    console.log('\nConnexion fermee.');
}
main().catch(err => console.error(err));
